import React from 'react';
import styles from './ResultadosCalculados.module.css';
import { useLactaTech, getLimitesNutricionales } from '../context/LactaTechContext';

function ResultadosCalculados() {
    const { state, calcularFortificacion, resetear } = useLactaTech();
    const { resultados, ui } = state;

    const handleCalcular = () => {
        calcularFortificacion();
    };

    const handleReset = () => {
        resetear();
    };

    // 🚀 OBTENER LÍMITES DINÁMICOS BASADOS EN EL PESO
    const { limites } = getLimitesNutricionales(state.paciente.peso);
    const limitesActuales = limites; 

    /**
     * Calcula el porcentaje de llenado de la barra de progreso
     * mapeando el valor total o por kg a un rango visual.
     * @param {number} valorTotal - El valor nutricional total (g/día).
     * @param {string} tipo - El tipo de nutriente ('proteina', 'lipidos', 'carbohidratos', 'energia').
     * @returns {string} Porcentaje entre 0 y 100.
     */
    const calcularPorcentajeBarra = (valorTotal, tipo) => {
        if (!resultados.detalles || !resultados.detalles.pesoKg) return 0;
        
        // 1. Determinar el valor por unidad de peso (g/kg/día o kcal/kg/día)
        const valorPorKg = (tipo === 'energia') 
            ? resultados.densidadEnergetica // Ya es kcal/kg/día
            : (valorTotal / resultados.detalles.pesoKg); 

        // 2. Límites de visualización (amplios)
        const limitesVisuales = {
            proteina: { min: 1, max: 5.5 }, 
            lipidos: { min: 1, max: 10.0 }, 
            carbohidratos: { min: 3, max: 17.0 }, 
            energia: { min: 40, max: 165 }, 
        };

        const limitesVisual = limitesVisuales[tipo];

        if (!limitesVisual) return 0;
        
        // Fórmula de mapeo: (Valor - Min_Visual) / (Max_Visual - Min_Visual) * 100
        let porcentaje = ((valorPorKg - limitesVisual.min) / (limitesVisual.max - limitesVisual.min)) * 100;
        
        // Limitar el resultado entre 0% y 100%
        porcentaje = Math.max(0, Math.min(100, porcentaje));

        return porcentaje.toFixed(1);
    };

    /**
     * Determina el estado del objetivo nutricional, usando los límites dinámicos.
     * @param {string} tipo - El tipo de nutriente.
     * @param {object} resultados - Objeto de resultados del cálculo.
     * @returns {string} Cadena de texto indicando si está 'Dentro del rango', 'Por debajo', o 'Por encima'.
     */
    const obtenerPorcentajeObjetivo = (tipo, resultados) => {
        if (!resultados || !resultados.detalles) return '';

        const pesoKg = resultados.detalles.pesoKg ?? 1;

        // Si el tipo no es nutricional o energético, retorna vacío
        if (!limitesActuales[tipo]) return ''; 

        const min = limitesActuales[tipo].min;
        const max = limitesActuales[tipo].max;
        let valor, unidad;

        switch (tipo) {
            case 'proteina':
                valor = (resultados.aporteProteicoTotal ?? 0) / pesoKg;
                unidad = 'g/kg/día';
                break;
            case 'lipidos':
                valor = (resultados.aporteLipidicoTotal ?? 0) / pesoKg;
                unidad = 'g/kg/día';
                break;
            case 'carbohidratos':
                valor = (resultados.aporteCarbohidratosTotal ?? 0) / pesoKg;
                unidad = 'g/kg/día';
                break;
            case 'energia':
                valor = resultados.densidadEnergetica ?? 0;
                unidad = 'kcal/kg/día';
                break;
            default:
                return '';
        }

        if (valor >= min && valor <= max) {
            return '(Dentro del rango)';
        }
        if (valor < min) {
            return `(Por debajo del mínimo ${min.toFixed(1)}${unidad})`;
        }
        // Mayor que el máximo
        return `(Por encima del máximo ${max.toFixed(1)}${unidad})`;
    };
    
    // --- Variables Auxiliares Calculadas (Aseguramos que los valores sean números) ---
    
    const apProteina = resultados.aporteProteicoTotal ?? 0;
    const apCarbohidratos = resultados.aporteCarbohidratosTotal ?? 0;
    const apLipidos = resultados.aporteLipidicoTotal ?? 0;
    const enTotal = resultados.energiaTotal ?? 1; // Usamos 1 para evitar división por cero si no hay cálculo

    const energiaProteica = apProteina * 4;
    const energiaLipidica = apLipidos * 9;
    const energiaCarbohidratos = apCarbohidratos * 4;
    const energiaNoProteica = energiaLipidica + energiaCarbohidratos;


    // --- Ratios Auxiliares ---
    const deficitEnergetico = enTotal - (limitesActuales.energia.min * resultados.detalles?.pesoKg); // Si es negativo, hay superávit
    const ratioProtEnergia = (100 * apProteina) / enTotal;
    const ratioProtEnergiaNoProt = (100 * apProteina) / energiaNoProteica; // Ojo si energiaNoProteica es 0
    const ratioEnergiaProtTotal = (energiaProteica / enTotal) * 100;
    const ratioEnergiaNoProtTotal = (energiaNoProteica / enTotal) * 100;
    const ratioCarbNoProt = (energiaCarbohidratos / energiaNoProteica) * 100;
    const ratioLipidosNoProt = (energiaLipidica / energiaNoProteica) * 100;

    // Función auxiliar para obtener el color del rango de un nutriente
    const getColorRango = (tipo, valorPorKg) => {
        const min = limitesActuales[tipo]?.min ?? 0;
        const max = limitesActuales[tipo]?.max ?? Infinity;
        
        if (valorPorKg < min) return '#f6ad55'; // Naranja (bajo)
        if (valorPorKg > max) return '#e53e3e'; // Rojo (alto)
        return '#38a169'; // Verde (óptimo)
    };


    return (
        <div className={styles.resultadosCalculados}>
            <div className={styles.resultadosContent}> 
                <div className={styles.accionArea}>
                    <div className={styles.botonesAccion}>
                        <button 
                            className={styles.btnCalcular}
                            onClick={handleCalcular}
                            disabled={ui.calculando}
                        >
                            {ui.calculando ? (
                                <>
                                    <div className={styles.loadingSpinner}></div>
                                    Calculando...
                                </>
                            ) : (
                                <>
                                    <div className={styles.btnIcon}>+</div>
                                    CALCULAR FORTIFICACIÓN
                                </>
                            )}
                        </button>
                    </div>

                    {ui.errores.calculo && (
                        <div className={styles.errorMessage}>
                            {ui.errores.calculo}
                        </div>
                    )}
                </div>
                
                {ui.mostrarResultados ? (
                    <div className={styles.resultadosGrid}> 
                        {/* Resultado 1: Proteína */}
                        <div className={styles.resultadoItem}>
                            <div className={styles.twoColumnLayout}>
                                <div className={styles.mainProgressSection}>
                                    <h4 className={styles.resultadoLabel}>Aporte Proteico Total ({limitesActuales.proteina.min.toFixed(1)}-{limitesActuales.proteina.max.toFixed(1)} g/kg/día)</h4>
                                    <div className={styles.progressBar}>
                                        <div
                                            className={styles.progressFill}
                                            style={{
                                                width: `${calcularPorcentajeBarra(apProteina, 'proteina')}%`,
                                                backgroundColor: getColorRango('proteina', apProteina / (resultados.detalles?.pesoKg ?? 1)),
                                            }}
                                        ></div>
                                    </div>
                                </div>

                                <div className={styles.rangeSection}>
                                    <div className={styles.rightColumnContent}>
                                        <div className={styles.valueAndUnit}>
                                            <p className={styles.resultadoValue}>
                                                {apProteina.toFixed(2)}
                                            </p>
                                            <p className={styles.unitText}>g/día</p>
                                        </div>
                                        <div
                                            className={styles.rangeBox}
                                            style={{
                                                backgroundColor: getColorRango('proteina', apProteina / (resultados.detalles?.pesoKg ?? 1))
                                            }}
                                        >
                                            <p className={styles.rangeText}>
                                                {obtenerPorcentajeObjetivo('proteina', resultados)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Resultado 2: Lípidos */}
                        <div className={styles.resultadoItem}>
                            <div className={styles.twoColumnLayout}>
                                <div className={styles.mainProgressSection}>
                                    <h4 className={styles.resultadoLabel}>Aporte Lipídico Total ({limitesActuales.lipidos.min.toFixed(1)}-{limitesActuales.lipidos.max.toFixed(1)} g/kg/día)</h4>
                                    <div className={styles.progressBar}>
                                        <div
                                            className={styles.progressFill}
                                            style={{
                                                width: `${calcularPorcentajeBarra(apLipidos, 'lipidos')}%`,
                                                backgroundColor: getColorRango('lipidos', apLipidos / (resultados.detalles?.pesoKg ?? 1))
                                            }}
                                        ></div>
                                    </div>
                                </div>
                                <div className={styles.rangeSection}>
                                    <div className={styles.rightColumnContent}>
                                        <div className={styles.valueAndUnit}>
                                            <p className={styles.resultadoValue}>
                                                {apLipidos.toFixed(2)}
                                            </p>
                                            <p className={styles.unitText}>g/día</p>
                                        </div>
                                        <div
                                            className={styles.rangeBox}
                                            style={{
                                                backgroundColor: getColorRango('lipidos', apLipidos / (resultados.detalles?.pesoKg ?? 1))
                                            }}
                                        >
                                            <p className={styles.rangeText}>
                                                {obtenerPorcentajeObjetivo('lipidos', resultados)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Resultado 3: Carbohidratos */}
                        <div className={styles.resultadoItem}>
                            <div className={styles.twoColumnLayout}>
                                <div className={styles.mainProgressSection}>
                                    <h4 className={styles.resultadoLabel}>Aporte Carbohidratos Total ({limitesActuales.carbohidratos.min.toFixed(1)}-{limitesActuales.carbohidratos.max.toFixed(1)} g/kg/día)</h4>
                                    <div className={styles.progressBar}>
                                        <div
                                            className={styles.progressFill}
                                            style={{
                                                width: `${calcularPorcentajeBarra(apCarbohidratos, 'carbohidratos')}%`,
                                                backgroundColor: getColorRango('carbohidratos', apCarbohidratos / (resultados.detalles?.pesoKg ?? 1))
                                            }}
                                        ></div>
                                    </div>
                                </div>
                                <div className={styles.rangeSection}>
                                    <div className={styles.rightColumnContent}>
                                        <div className={styles.valueAndUnit}>
                                            <p className={styles.resultadoValue}>
                                                {apCarbohidratos.toFixed(2)}
                                            </p>
                                            <p className={styles.unitText}>g/día</p>
                                        </div>
                                        <div
                                            className={styles.rangeBox}
                                            style={{
                                                backgroundColor: getColorRango('carbohidratos', apCarbohidratos / (resultados.detalles?.pesoKg ?? 1))
                                            }}
                                        >
                                            <p className={styles.rangeText}>
                                                {obtenerPorcentajeObjetivo('carbohidratos', resultados)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Resultado 4: Gramos de Fortificador (Mantengo el circulo) */}
                        <div className={styles.resultadoItem}>
                            <h4 className={styles.resultadoLabel}>Gramos de Fortificador a Agregar</h4>
                            <div className={styles.circuloValor}>
                                {(resultados.gramosLiofNecesarios ?? 0).toFixed(2)}
                            </div>
                        </div>

                        {/* Resultado 5: Densidad Energética */}
                        <div className={styles.resultadoItem}>
                            <div className={styles.twoColumnLayout}>
                                <div className={styles.mainProgressSection}>
                                    <h4 className={styles.resultadoLabel}>Densidad Energética ({limitesActuales.energia.min}-{limitesActuales.energia.max} kcal/kg/día)</h4>
                                    <div className={styles.progressBar}>
                                        <div
                                            className={styles.progressFill}
                                            style={{
                                                width: `${calcularPorcentajeBarra(resultados.densidadEnergetica, 'energia')}%`,
                                                backgroundColor: getColorRango('energia', resultados.densidadEnergetica)
                                            }}
                                        ></div>
                                    </div>
                                </div>
                                <div className={styles.rangeSection}>
                                    <div className={styles.rightColumnContent}>
                                        <div className={styles.valueAndUnit}>
                                            <p className={styles.resultadoValue}>
                                                {resultados.densidadEnergetica ?? 0}
                                            </p>
                                            <p className={styles.unitText}>kcal/kg/día</p>
                                            
                                        </div>
                                        <div
                                            className={styles.rangeBox}
                                            style={{
                                                backgroundColor: getColorRango('energia', resultados.densidadEnergetica)
                                            }}
                                        >
                                            <p className={styles.rangeText}>
                                                {obtenerPorcentajeObjetivo('energia', resultados)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        {/* Resultado 6: Deficit calórico (Ahora Energía Total) */}
                        <div className={styles.resultadoItem}>
                            <h4 className={styles.resultadoLabel}>Deficit energético (Kcal/día)</h4>
                            <div className={styles.circuloValor}>
                                {deficitEnergetico.toFixed(0)}
                            </div>
                        </div>


                        {/* Resultado 7: Indicadores Clínicos (Ratios y Kcal) */}
                        <div className={styles.resultadoItem}>
                            <h4 className={styles.resultadoLabel}>Indicadores Clínicos</h4>
                            <div className={styles.resultadoFinalStatus}>
                                <h5>Ratios</h5>
                                <p><strong>Ratio Proteina-Energia:</strong> {ratioProtEnergia.toFixed(2)} g/100kcal</p>
                                <p><strong>Ratio Prot-Energia no prot:</strong> {ratioProtEnergiaNoProt.toFixed(2)} g/100kcal</p>
                                <p><strong>Ratio Energía Prot/Total:</strong> {ratioEnergiaProtTotal.toFixed(2)}%</p>
                                <p><strong>Ratio Energía No Prot/Total:</strong> {ratioEnergiaNoProtTotal.toFixed(2)}%</p>
                                <hr/>
                                <h5>Aportes en Kcal</h5>
                                <p><strong>Energía proteica:</strong> {energiaProteica.toFixed(2)} kcal</p>
                                <p><strong>Energía no proteica:</strong> {energiaNoProteica.toFixed(2)} kcal</p> 
                                <p><strong>Energía lipídica:</strong> {energiaLipidica.toFixed(2)} kcal</p>
                                <p><strong>Energía carbohidratos:</strong> {energiaCarbohidratos.toFixed(2)} kcal</p>
                                <hr/>
                                <h5>Ratios Energía No Prot</h5>
                                <p><strong>Carb vs Energía no prot:</strong> {ratioCarbNoProt.toFixed(2)}%</p>
                                <p><strong>Lípidos vs Energía no prot:</strong> {ratioLipidosNoProt.toFixed(2)}%</p>
                            </div>
                        </div>

                        {/* Resultado Final (Panel de Resumen) */}
                        <div className={`${styles.resultadoFinal} ${resultados.esOptimo ? styles.optimo : styles.suboptimo}`}>
                            <div className={styles.resultadoFinalContent}>
                                <h4 className={styles.resultadoFinalTitle}>Fortificación Calculada</h4>
                                <p className={styles.resultadoFinalStatus}>
                                    {resultados.esOptimo ? '✓ Dentro de rangos seguros' : '⚠ Revisar parámetros'}
                                </p>
                                <p className={styles.resultadoFinalDetalle}>
                                    Volumen total de leche diaria: {(state.paciente.volumenLeche * (resultados.detalles?.pesoKg ?? 0)).toFixed(0)} ml
                                </p>
                                <p className={styles.resultadoFinalDetalle}>
                                    Densidad del fortificador: 1.4 g/ml aplicada
                                </p>
                                {resultados.detalles && (
                                    <details className={styles.detallesCalculos}>
                                        <summary className={styles.detallesSummary}>Ver detalles del cálculo</summary>
                                        <div className={styles.detallesContent}>
                                            <p><strong>Requerimiento:</strong> {resultados.detalles.requerimientoProteinas?.toFixed(2) ?? 0} g/día</p>
                                            <p><strong>Aporte P. leche:</strong> {resultados.detalles.aporteLecheProteinas?.toFixed(2) ?? 0} g/día</p>
                                            <p><strong>Aporte P. fortificador:</strong> {resultados.detalles.aporteFortificadorProteinas?.toFixed(2) ?? 0} g/día</p>
                                            
                                            {/* ⚠️ Nota: Estas propiedades deben ser guardadas en el objeto 'detalles' en LactaTechContext */}
                                            <p><strong>Aporte L. leche:</strong> {resultados.detalles.aporteLecheLipidos?.toFixed(2) ?? 0} g/día</p>
                                            <p><strong>Aporte L. fortificador:</strong> {resultados.detalles.aporteFortificadorLipidos?.toFixed(2) ?? 0} g/día</p>
                                            <p><strong>Aporte C. leche:</strong> {resultados.detalles.aporteLecheCarbohidratos?.toFixed(2) ?? 0} g/día</p>
                                            <p><strong>Aporte C. fortificador:</strong> {resultados.detalles.aporteFortificadorCarbohidratos?.toFixed(2) ?? 0} g/día</p>
                                            <p><strong>Composición usada:</strong> P:{resultados.detalles.composicionUsada?.proteina} Lac:{resultados.detalles.composicionUsada?.lactosa} Li:{resultados.detalles.composicionUsada?.lipidos}</p>
                                        </div>
                                    </details>
                                )}
                            </div>
                            
                            <div className={styles.resultadoFinalPorcentaje}>
                                <span className={styles.porcentajeNumero}>{(resultados.optimizacionAlcanzada ?? 0).toFixed(0)}%</span>
                                <span className={styles.porcentajeLabel}>Optimización</span>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className={styles.sinResultados}>
                        <div className={styles.placeholderContent}>
                            <h4>Esperando cálculo...</h4>
                            <p>{`Complete los datos de entrada y presione "Calcular" para ver los resultados`}</p>
                        </div>
                    </div>
                )}

                {ui.mostrarResultados && (
                    <button 
                        className={styles.btnReset}
                        onClick={handleReset}
                    >
                        Nuevo Cálculo
                    </button>
                )}  
            </div> 
        </div>
    );
}

export default ResultadosCalculados;