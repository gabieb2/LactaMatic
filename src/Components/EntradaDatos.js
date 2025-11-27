import React from 'react';
import styles from './EntradaDatos.module.css';
import { useLactaTech, getPesoCategoria } from '../context/LactaTechContext';
import { useData } from '@/context/DataContext';

function EntradaDatos() {
    // Obtenemos el estado y las funciones de actualización del contexto
    const { state, updateState, setFortificadorComercial } = useLactaTech();
    
    // Obtenemos la lista de fortificadores (asumiendo que viene de useData)
    // El primer elemento es probablemente el encabezado, por eso se usa .slice(1) en las opciones.
    const { fortificador } = useData(); 

    // 💡 ACCESO AL ESTADO CORREGIDO: Accedemos directamente a la composición del fortificador
    const fortificadorSeleccionado = state.fortificador.composicion; 
    const selectedFortifierName = fortificadorSeleccionado.nombre || '';

    // --- Handlers de Cambio ---
    
    const handleLecheMetodoChange = (metodo) => {
        updateState('lecheMetodo', metodo);
    };

    const handleFortificacionMetodoChange = (metodo) => {
        updateState('fortificacionMetodo', metodo);
    };

    const handleParaenteralChange = (metodo) => {
        updateState('paraenteralMetodo', metodo);
    };

    const options = Array.isArray(fortificador) ? fortificador.slice(1) : [];

    const handleFortificadorChange = (e) => {
        const selectedValue = e.target.value;

        // Manejo del fortificador personalizado
        if (selectedValue === "Personalizado") {
             // Llama a setFortificadorComercial con un array que representa el fortificador personalizado
             // Usamos strings vacías para los valores numéricos iniciales.
             setFortificadorComercial(['personalizado_id', 'Personalizado', '', '', '']); 
             return;
        }
        
        // Busca la fila completa del fortificador seleccionado por su nombre (índice 1)
        const filaSeleccionada = options.find(fila => fila[1] === selectedValue);

        if (filaSeleccionada) {
            setFortificadorComercial(filaSeleccionada);
        }
    };
    
    const handleLecheManualChange = (campo, valor) => {
        updateState(`lecheManual.${campo}`, valor);
    };

    const handleParaenteralManualChange = (campo, valor) => {
        updateState(`paraenteralManual.${campo}`, valor);
    };

    const handleLecheEstimadoChange = (campo, valor) => {
        updateState(`lecheEstimado.${campo}`, valor);
    };

    const handlePacienteChange = (campo, valor) => {
        updateState(`paciente.${campo}`, valor);
    };

    const categoriaActual = getPesoCategoria(state.paciente.peso);


    return (
        <div className={styles.entradaDatosContainer}>
            <div className={styles.entradaDatos}>
                
                {/* -------------------- Sección 0: Parámetros del Paciente -------------------- */}
                <div className={styles.inputSection}>
                    <h3 className={styles.inputTitle}>Parámetros del Paciente</h3>
                    <p className={styles.inputSubtitle}>Indique el peso del paciente</p>

                    <div className={styles.inputRow}>
                        <label>Peso:</label>
                        <input
                            type="number"
                            step="0.1"
                            min="0.0"
                            value={state.paciente.peso}
                            onChange={(e) => handlePacienteChange('peso', e.target.value)}
                            placeholder="1.5" />
                        <span>kg</span>
                    </div>
                    {categoriaActual && ( 
                        <div className={`${styles.categoriaTag} ${styles[categoriaActual.className]}`}>
                            {categoriaActual.text}
                        </div>
                    )}
                
                </div>

                {/* -------------------- Sección 0.5: Nutrición Paraenteral -------------------- */}
                <div className={styles.inputSection}>
                    <h3 className={styles.inputTitle}>Nutrición Paraenteral</h3>
                    <p className={styles.inputSubtitle}>Indique si el neonato recibe nutrición paraenteral</p>
                    <div className={styles.buttonGroup}>
                        <button
                            className={`${styles.toggleButton} ${state.paraenteralMetodo === 'no' ? styles.active : ''}`}
                            onClick={() => handleParaenteralChange('no')}
                        >No          
                        </button>

                        <button
                            className={`${styles.toggleButton} ${state.paraenteralMetodo === 'si' ? styles.active : ''}`}
                            onClick={() => handleParaenteralChange('si')}
                        >Sí 
                        </button>
                    </div>

                    {/* Campos condicionales para paraenteral */}
                    {state.paraenteralMetodo === 'si' && (
                        <div className={styles.camposDinamicos}>
                            <p className={styles.inputSubtitle}>Por favor indique los valores de nutrición paraenteral diaria</p>
                            <div className={styles.inputRow}>
                                <label>Aminoácidos:</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0.0"
                                    value={state.paraenteralManual.proteina}
                                    onChange={(e) => handleParaenteralManualChange('proteina', e.target.value)}
                                    placeholder="0.00" />
                                <span>g/100ml</span>
                            </div>
                            <div className={styles.inputRow}>
                                <label>Carbohidratos (Glucosa):</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0.0"
                                    value={state.paraenteralManual.lactosa}
                                    onChange={(e) => handleParaenteralManualChange('lactosa', e.target.value)}
                                    placeholder="0.00" />
                                <span>g/100ml</span>
                            </div>
                            <div className={styles.inputRow}>
                                <label>Lípidos:</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0.0"
                                    value={state.paraenteralManual.lipidos}
                                    onChange={(e) => handleParaenteralManualChange('lipidos', e.target.value)}
                                    placeholder="0.00" />
                                <span>g/100ml</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* -------------------- Sección 1: Leche Fluida -------------------- */}
                <div className={styles.inputSection}>
                    <h3 className={styles.inputTitle}>Leche Fluida</h3>
                    <p className={styles.inputSubtitle}>Método de determinación:</p>

                    <div className={styles.buttonGroup}>
                        <button
                            className={`${styles.toggleButton} ${state.lecheMetodo === 'manual' ? styles.active : ''}`}
                            onClick={() => handleLecheMetodoChange('manual')}
                        >Composición conocida (Miris/Test)
                        </button>

                        <button
                            className={`${styles.toggleButton} ${state.lecheMetodo === 'estimado' ? styles.active : ''}`}
                            onClick={() => handleLecheMetodoChange('estimado')}
                        >Estimado por días de puerperio
                        </button>
                    </div>

                    {/* Campos condicionales para leche */}
                    {state.lecheMetodo === 'manual' ? (
                        <div className={styles.camposDinamicos}>
                            <div className={styles.inputRow}>
                                <label>Proteína:</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={state.lecheManual.proteina}
                                    onChange={(e) => handleLecheManualChange('proteina', e.target.value)}
                                    placeholder="0.00" />
                                <span>g/100ml</span>
                            </div>
                            <div className={styles.inputRow}>
                                <label>Lactosa:</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0.0"
                                    value={state.lecheManual.lactosa}
                                    onChange={(e) => handleLecheManualChange('lactosa', e.target.value)}
                                    placeholder="0.00" />
                                <span>g/100ml</span>
                            </div>
                            <div className={styles.inputRow}>
                                <label>Lípidos:</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0.0"
                                    value={state.lecheManual.lipidos}
                                    onChange={(e) => handleLecheManualChange('lipidos', e.target.value)}
                                    placeholder="0.00" />
                                <span>g/100ml</span>
                            </div>
                        </div>
                    ) : (
                        <div className={styles.camposDinamicos}>
                            <div className={styles.inputRow}>
                                <label>Tipo:</label>
                                <select
                                    value={state.lecheEstimado.tipoLeche}
                                    onChange={(e) => handleLecheEstimadoChange('tipoLeche', e.target.value)}
                                >
                                    <option value="preterm">Pretérmino</option>
                                    <option value="term">A término</option>
                                </select>
                            </div>
                            <div className={styles.inputRow}>
                                <label>Días puerperio:</label>
                                <input
                                    type="number"
                                    value={state.lecheEstimado.diasPuerperio}
                                    onChange={(e) => handleLecheEstimadoChange('diasPuerperio', e.target.value)}
                                    placeholder="0" />
                                <span>días</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* -------------------- Sección 2: Fortificador -------------------- */}
                <div className={styles.inputSection}>
                    <h3 className={styles.inputTitle}>Fortificador</h3>
                    <p className={styles.inputSubtitle}>Seleccione el fortificador a utilizar</p>

                    <div className={styles.fortificadorSelector}>
                        <select 
                            onChange={handleFortificadorChange} 
                            className={styles.fortificadorDropdown}
                            // Usamos el nombre de la composición como valor controlado
                            value={selectedFortifierName} 
                        >
                            <option value="" disabled hidden>Seleccione un fortificador</option> 
                            {options.map((fila, i) => (
                                <option key={i} value={fila[1]}>
                                    {fila[1]} 
                                </option>
                            ))}
                            <option value="Personalizado">Personalizado</option>
                        </select>
                    </div>

                    {/* MOSTRAR DETALLES DEL FORTIFICADOR SELECCIONADO (Comercial) */}
                    {fortificadorSeleccionado.nombre && fortificadorSeleccionado.nombre !== 'Personalizado' && (
                        <div className={styles.fortificadorDetalles}>
                        <p>                        
                            Composición por 100g de fortificador:
                        </p>
                        <div className={styles.detallesRow}>
                            {/* CAMBIO AQUÍ: Usar <strong> para negrita */}
                            <span><strong>Proteína:</strong> {fortificadorSeleccionado.proteinaLiof} g</span>
                            <span><strong>Lactosa:</strong> {fortificadorSeleccionado.lactosaLiof} g</span>
                            <span><strong>Lípidos:</strong> {fortificadorSeleccionado.lipidosLiof} g</span>
                        </div>
                    </div>
                    )}
                    
                    {/* Modo Personalizado */}
                    {fortificadorSeleccionado.nombre === 'Personalizado' && (
                        <div className={styles.fortificadorPersonalizado}>
                            <p>
                                **Ingrese los valores nutricionales por 100g de fortificador:**
                            </p>
                            {/* Aquí irían inputs para Proteína, Lactosa, Lípidos, etc. para el modo Personalizado */}
                        </div>
                    )}
                </div>


                {/* -------------------- Sección 3: Método de Fortificación -------------------- */}
                <div className={styles.inputSection}>
                    <h3 className={styles.inputTitle}>Método de Fortificación</h3>
                    <div className={styles.buttonGroup}>
                        <button
                            className={`${styles.toggleButton} ${state.fortificacionMetodo === 'standard' ? styles.active : ''}`}
                            onClick={() => handleFortificacionMetodoChange('standard')}
                        >Fortificación estándar 1g /25ml
                        </button>

                        <button
                            className={`${styles.toggleButton} ${state.fortificacionMetodo === 'proteinAdjusted' ? styles.active : ''}`}
                            onClick={() => handleFortificacionMetodoChange('proteinAdjusted')}
                        >Ajustado para alcanzar target proteico
                        </button>
                    </div>
                    
                    {/* Campos condicionales para fortificación */}
                    {state.fortificacionMetodo === 'standard' ? (
                        <div className={styles.camposDinamicos}>
                            <div className={styles.inputRow}>
                                <label>Vol. leche:</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    min="5"
                                    max="300"
                                    value={state.paciente.volumenLeche}
                                    onChange={(e) => handlePacienteChange('volumenLeche', e.target.value)} />
                                <span>ml/kg/día</span>
                            </div>       
                        </div>
                        
                    ) : (
                        <div className={styles.camposDinamicos}>
                            <div className={styles.inputRow}>
                                <label>Target prot.:</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    min="3.5"
                                    max="4.5"
                                    value={state.paciente.targetProteina}
                                    onChange={(e) => handlePacienteChange('targetProteina', e.target.value)} />
                                <span>g/kg/día</span>
                                <small>(3.5-4.5)</small>
                            </div>

                            <div className={styles.inputRow}>
                                <label>Vol. leche:</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    min="5"
                                    max="300"
                                    value={state.paciente.volumenLeche}
                                    onChange={(e) => handlePacienteChange('volumenLeche', e.target.value)} />
                                <span>ml/kg/día</span>
                            </div>       
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
    
}
export default EntradaDatos;