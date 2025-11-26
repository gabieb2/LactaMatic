import React, { createContext, useContext, useState } from 'react';



// Valores por defecto basados en nuestro análisis del Excel
const DEFAULT_VALUES = {
    // Composiciones promedio de leche humana
    LECHE_PROMEDIO: {
        term: { proteina: 1.04, lactosa: 7.19, lipidos: 2.96 },
        preterm: { proteina: 1.72, lactosa: 5.58, lipidos: 3.04 }
    },

    // Fortificador comercial estándar
    FORTIFICADOR_COMERCIAL: {
        nombre: '',
        proteinaLiof: 0,  // g/100g liofilizado
        lactosaLiof: 0,   // g/100g liofilizado  
        lipidosLiof: 0    // g/100g liofilizado
    },

    // Constantes físicas
    DENSIDAD_LIOFILIZADO: 1.4,  // g/ml
    VOLUMEN_LECHE_ESTANDAR: 150  // ml/kg/día
};

// Rangos objetivo nutricionales dinámicos (Por categoría de peso)
const RANGOS_OBJETIVO_DINAMICOS = {
    ebpn: { proteina: { min: 4.0, max: 4.5 }, lipidos: { min: 5.5, max: 8.5 }, carbohidratos: { min: 11, max: 15 }, energia: { min: 120, max: 140 } },
    mbpn: { proteina: { min: 3.8, max: 4.2 }, lipidos: { min: 5.0, max: 8.0 }, carbohidratos: { min: 11, max: 15 }, energia: { min: 115, max: 135 } },
    bp: { proteina: { min: 3.5, max: 4.0 }, lipidos: { min: 4.8, max: 8.1 }, carbohidratos: { min: 11, max: 15 }, energia: { min: 115, max: 130 } },
    normal: { proteina: { min: 3.0, max: 3.5 }, lipidos: { min: 4.5, max: 7.5 }, carbohidratos: { min: 11, max: 15 }, energia: { min: 110, max: 130 } },
    default: { proteina: { min: 3.5, max: 4.5 }, lipidos: { min: 4.8, max: 8.1 }, carbohidratos: { min: 11, max: 15 }, energia: { min: 115, max: 140 } },
};

/**
 * Determina la categoría de peso del paciente y retorna un objeto descriptivo.
 * @param {string | number} peso - Peso en kg.
 */
export const getPesoCategoria = (peso) => {
    const pesoNum = parseFloat(peso);
    if (isNaN(pesoNum) || pesoNum <= 0) {
        return { key: 'default', text: 'Ingrese un peso válido', className: 'default' };
    }

    const pesoGramos = pesoNum * 1000;

    if (pesoGramos < 1000) return { key: 'ebpn', text: 'Bajo Peso Extremo al Nacer (<1.000 g)', className: 'ebpn' };
    if (pesoGramos <= 1500) return { key: 'mbpn', text: 'Muy Bajo Peso al Nacer (1.000-1.500 g)', className: 'mbpn' };
    if (pesoGramos <= 2500) return { key: 'bp', text: 'Bajo Peso (1.500-2.500 g)', className: 'bp' };
    return { key: 'normal', text: 'Peso normal (>2.500 g)', className: 'normal' };
};

/**
 * Retorna la categoría de peso y los límites nutricionales objetivos asociados.
 * Esta es la función que usarán los componentes (EntradaDatos y ResultadosCalculados).
 * @param {string | number} peso - Peso en kg.
 */
export const getLimitesNutricionales = (peso) => {
    const categoria = getPesoCategoria(peso);
    const limites = RANGOS_OBJETIVO_DINAMICOS[categoria.key] || RANGOS_OBJETIVO_DINAMICOS.default;
    return { ...categoria, limites };
};

// =================================================================
// ⚙️ CONTEXTO Y PROVEEDOR
// =================================================================

// Creamos el contexto principal de Chechomatic
export const LactaTechContext = createContext();

// Proveedor de contexto
export const LactaTechProvider = ({ children }) => {
    // Estado principal de la aplicación
    const [state, setState] = useState({
        // Datos de entrada - Leche Fluida
        lecheMetodo: 'estimado', // 'manual' | 'estimado'
        lecheManual: {
            proteina: '',
            lactosa: '',
            lipidos: ''
        },
        paraenteralMetodo: 'no', // 'si' | 'no' 
        paraenteralManual: {
            proteina: '',
            lactosa: '',
            lipidos: ''
        },
        lecheEstimado: {
            tipoLeche: 'preterm', // 'term' | 'preterm'
            diasPuerperio: ''
        },
        fortificacionMetodo: 'standard', // 'standard' | 'proteinAdjusted'

        // Datos de entrada - Fortificador
        fortificador: {
            tipo: 'comercial', // 'comercial' | 'personalizado'
            composicion: DEFAULT_VALUES.FORTIFICADOR_COMERCIAL
        },

        // Datos de entrada - Parámetros del paciente
        paciente: {
            peso: '',              // kg
            targetProteina: 4.0,   // g/kg/día
            volumenLeche: 150      // ml/kg/día
        },

        // Resultados calculados
        resultados: {
            aporteProteicoTotal: 0,
            aporteCarbohidratosTotal: 0,
            aporteLipidicoTotal: 0,
            gramosLiofNecesarios: 0,
            densidadEnergetica: 0,
            volumenFortificador: 0,
            optimizacionAlcanzada: 0,
            esOptimo: false,
            pesoKg: 0,
        },

        // Estados de UI
        ui: {
            calculando: false,
            mostrarResultados: false,
            errores: {}
        }
    });

    const setFortificadorComercial = (fila) => {
        const toNumber = (val) => {
            if (!val) return 0;
            // Reemplazar coma decimal por punto y convertir
            const num = Number(String(val).replace(",", "."));
            return isNaN(num) ? 0 : num;
        };

        const composicion = {
            nombre: fila[1] || '',
            proteinaLiof: toNumber(fila[2]),
            lactosaLiof: toNumber(fila[3]),
            lipidosLiof: toNumber(fila[4]),
        };

        setState(prev => ({
            ...prev,
            fortificador: {
                tipo: 'comercial',
                composicion
            }
        }));
    };


    // Función para actualizar cualquier parte del estado
    const updateState = (path, value) => {
        setState(prev => {
            const newState = { ...prev };

            // Navegar por el path y actualizar el valor
            const keys = path.split('.');
            let current = newState;

            for (let i = 0; i < keys.length - 1; i++) {
                if (!current[keys[i]]) current[keys[i]] = {};
                current = current[keys[i]];
            }

            current[keys[keys.length - 1]] = value;

            return newState;
        });
    };

    // Función auxiliar para ajustar composición por días de puerperio
    const ajustarPorDiasPuerperio = (composicionBase, diasPuerperio) => {
        let factorProteina = 1;
        let factorLactosa = 1;
        let factorLipidos = 1;

        if (diasPuerperio <= 5) {
            factorProteina = 1.8;
            factorLactosa = 0.6;
            factorLipidos = 0.8;
        } else if (diasPuerperio <= 14) {
            const progreso = (diasPuerperio - 5) / 9;
            factorProteina = 1.8 - (0.8 * progreso);
            factorLactosa = 0.6 + (0.4 * progreso);
            factorLipidos = 0.8 + (0.2 * progreso);
        }

        return {
            proteina: Math.round((composicionBase.proteina * factorProteina) * 100) / 100,
            lactosa: Math.round((composicionBase.lactosa * factorLactosa) * 100) / 100,
            lipidos: Math.round((composicionBase.lipidos * factorLipidos) * 100) / 100
        };
    };

    // Función auxiliar para calcular energía más precisa (kcal/kg/día)
    const calcularEnergia = (aporteTotal, peso) => {
        // 4 kcal/g proteína + 4 kcal/g lactosa + 9 kcal/g lípidos
        const energiaTotal = (aporteTotal.proteinas * 4) + (aporteTotal.lactosa * 4) + (aporteTotal.lipidos * 9);
        return peso > 0 ? energiaTotal / peso : 0;
    };

    // Función auxiliar para calcular energía total (kcal/día)
    const calcularEnergiaTotal = (aporteTotal) => {
        return (aporteTotal.proteinas * 4) + (aporteTotal.lactosa * 4) + (aporteTotal.lipidos * 9);
    };

    // Función para verificar seguridad de la fortificación
    const verificarSeguridadFortificacion = (densidadEnergetica, peso) => {
        const limites = {
            densidadEnergeticaMin: 100,
            densidadEnergeticaMax: 150,
            pesoMinimo: 0.5
        };

        return (
            densidadEnergetica >= limites.densidadEnergeticaMin &&
            densidadEnergetica <= limites.densidadEnergeticaMax &&
            peso >= limites.pesoMinimo
        );
    };

    // Función para calcular la fortificación
    const calcularFortificacion = () => {
        updateState('ui.calculando', true);
        const pesoKg = parseFloat(state.paciente.peso) || 0;
        const targetProteina = parseFloat(state.paciente.targetProteina) || 4.0;
        const volumenLecheDiario = (parseFloat(state.paciente.volumenLeche) || 150) * pesoKg;

        try {
            // VALIDACIONES INICIALES
            if (pesoKg <= 0 || volumenLecheDiario <= 0) {
                throw new Error('Peso y volumen de leche deben ser mayores a 0');
            }

            // 1. Determinar composición de leche base
            let composicionLeche;
            if (state.lecheMetodo === 'manual') {
                composicionLeche = {
                    proteina: parseFloat(state.lecheManual.proteina) || 0,
                    lactosa: parseFloat(state.lecheManual.lactosa) || 0,
                    lipidos: parseFloat(state.lecheManual.lipidos) || 0
                };
            } else {
                const composicionBase = DEFAULT_VALUES.LECHE_PROMEDIO[state.lecheEstimado.tipoLeche];
                const diasPuerperio = parseInt(state.lecheEstimado.diasPuerperio) || 15;
                composicionLeche = ajustarPorDiasPuerperio(composicionBase, diasPuerperio);
            }

            // 2. Calcular requerimientos y aporte de leche sola
            const requerimientoProteinas = pesoKg * targetProteina; // g/día

            const aporteLeche = {
                proteinas: (composicionLeche.proteina * volumenLecheDiario) / 100,
                lactosa: (composicionLeche.lactosa * volumenLecheDiario) / 100,
                lipidos: (composicionLeche.lipidos * volumenLecheDiario) / 100
            };

            // 3. CALCULAR DÉFICIT NUTRICIONAL
            const deficitProteinas = Math.max(0, requerimientoProteinas - aporteLeche.proteinas);

            // 4. Calcular gramos de fortificador necesarios
            let gramosLiofNecesarios;

            if (state.fortificacionMetodo === 'proteinAdjusted') {
                // Modo Ajustado: Calcula gramos para cubrir el déficit de proteínas
                const proteinaLiof = state.fortificador.composicion.proteinaLiof;
                gramosLiofNecesarios = (deficitProteinas * 100) / (proteinaLiof > 0 ? proteinaLiof : 1);
            } else {
                // Modo Estándar: 1g por cada 25ml de leche
                gramosLiofNecesarios = Math.ceil(volumenLecheDiario / 25);
            }

            // 5. Calcular volumen y aportes del fortificador
            const volumenFortificador = gramosLiofNecesarios / DEFAULT_VALUES.DENSIDAD_LIOFILIZADO;

            const aporteFortificador = {
                proteinas: (gramosLiofNecesarios * state.fortificador.composicion.proteinaLiof) / 100,
                lactosa: (gramosLiofNecesarios * state.fortificador.composicion.lactosaLiof) / 100,
                lipidos: (gramosLiofNecesarios * state.fortificador.composicion.lipidosLiof) / 100
            };

            // 6. Calcular totales finales
            const aporteTotal = {
                proteinas: aporteLeche.proteinas + aporteFortificador.proteinas,
                lactosa: aporteLeche.lactosa + aporteFortificador.lactosa,
                lipidos: aporteLeche.lipidos + aporteFortificador.lipidos
            };

            // 7. Calcular métricas finales
            const densidadEnergetica = calcularEnergia(aporteTotal, pesoKg);
            const energiaTotal = calcularEnergiaTotal(aporteTotal);
            const optimizacionAlcanzada = requerimientoProteinas > 0 ?
                Math.min(100, (aporteTotal.proteinas / requerimientoProteinas) * 100) : 0;

            // 8. Verificar rangos de seguridad
            const esSeguro = verificarSeguridadFortificacion(densidadEnergetica, pesoKg);

            // Actualizar resultados (Redondeo para visualización)
            updateState('resultados', {
                aporteProteicoTotal: Math.round(aporteTotal.proteinas * 100) / 100,
                aporteCarbohidratosTotal: Math.round(aporteTotal.lactosa * 100) / 100,
                aporteLipidicoTotal: Math.round(aporteTotal.lipidos * 100) / 100,
                gramosLiofNecesarios: Math.round(gramosLiofNecesarios * 100) / 100,
                densidadEnergetica: Math.round(densidadEnergetica),
                energiaTotal: Math.round(energiaTotal),
                volumenFortificador: Math.round(volumenFortificador * 100) / 100,
                optimizacionAlcanzada: Math.round(optimizacionAlcanzada),
                esOptimo: optimizacionAlcanzada >= 80 && optimizacionAlcanzada <= 110 && esSeguro,

                // Datos adicionales para debug/resultados
                detalles: {
                        pesoKg,
                        requerimientoProteinas: Math.round(requerimientoProteinas * 100) / 100,
                        aporteLecheProteinas: Math.round(aporteLeche.proteinas * 100) / 100,
                        aporteFortificadorProteinas: Math.round(aporteFortificador.proteinas * 100) / 100,
                        composicionUsada: composicionLeche,
                        aporteLecheLipidos: Math.round(aporteLeche.lipidos * 100) / 100,
                        aporteFortificadorLipidos: Math.round(aporteFortificador.lipidos * 100) / 100,
                        aporteLecheCarbohidratos: Math.round(aporteLeche.lactosa * 100) / 100,
                        aporteFortificadorCarbohidratos: Math.round(aporteFortificador.lactosa * 100) / 100,
                         }
            });

            updateState('ui.mostrarResultados', true);
            updateState('ui.errores', {});

        } catch (error) {
            console.error('Error en cálculo:', error);
            updateState('ui.errores.calculo', error.message || 'Error en el cálculo. Verifique los datos ingresados.');
        } finally {
            updateState('ui.calculando', false);
        }
    };

    // Función para resetear la aplicación
    const resetear = () => {
        setState(prev => ({
            ...prev,
            lecheManual: { proteina: '', lactosa: '', lipidos: '' },
            lecheEstimado: { tipoLeche: 'preterm', diasPuerperio: '' },
            paciente: { peso: '', targetProteina: 4.0, volumenLeche: 150 },
            resultados: {
                aporteProteicoTotal: 0,
                aporteCarbohidratosTotal: 0,
                aporteLipidicoTotal: 0,
                gramosLiofNecesarios: 0,
                densidadEnergetica: 0,
                volumenFortificador: 0,
                optimizacionAlcanzada: 0,
                pesoKg: 0,
                esOptimo: false
            },
            ui: { calculando: false, mostrarResultados: false, errores: {} }
        }));
    };

    return (
        <LactaTechContext.Provider value={{
            state,
            updateState,
            calcularFortificacion,
            resetear,
            setFortificadorComercial,
            DEFAULT_VALUES
        }}>
            {children}
        </LactaTechContext.Provider>
    );
};

// Hook para usar el contexto en los componentes
export const useLactaTech = () => {
    const context = useContext(LactaTechContext);
    if (!context) {
        throw new Error('useLactaTech debe usarse dentro de LactaTechProvider');
    }
    return context;
};