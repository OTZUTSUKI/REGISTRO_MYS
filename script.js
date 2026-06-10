/**
 * ==========================================================================
 * MYS SISTEMAS - SISTEMA INTELIGENTE DE GESTIÓN Y AUTOMATIZACIÓN
 * NÚCLEO DE LÓGICA DE NEGOCIO Y RENDERIZADO ASÍNCRONO
 * ==========================================================================
 */

// Estado global de la aplicación (Persistencia en LocalStorage)
let appState = {
    orders: [],
    historyLog: [],
    config: { lastSequence: 0, currentYear: 2026 }
};

// Diccionario de sugerencias inteligentes según la categoría del servicio técnico
const smartFailsDictionary = {
    "Laptop": ["No enciende", "Equipo lento", "Virus", "Formateo", "Pantalla azul", "Cambio SSD", "Cambio RAM"],
    "Computadora": ["No enciende", "Equipo lento", "Virus", "Formateo", "Pantalla azul", "Limpieza de hardware", "Ruido extraño"],
    "Impresora": ["No imprime", "Configuración", "Error tinta", "Atasco de papel", "Luz de error parpadea"],
    "Monitor": ["No da imagen", "Pantalla parpadea", "Líneas en pantalla", "Botón de encendido dañado"],
    "Servicio Técnico": ["Diagnóstico general", "Limpieza física profunda", "Respaldo de información"],
    "Instalación de Programas": ["Instalación de Office", "Activación de Antivirus", "Instalación de Software CAD/Diseño"],
    "Potenciamiento de Equipo": ["Instalación de SSD NVMe", "Aumento de memoria RAM", "Optimización de arranque"],
    "Mantenimiento": ["Mantenimiento preventivo", "Cambio de pasta térmica", "Soplado de polvo"],
    "Diagnóstico Técnico": ["Revisión por cortocircuito", "Evaluación de placa madre", "Prueba de componentes"],
    "Configuración Técnica": ["Configuración de red local", "Configuración de router corporativo", "Políticas de backup"]
};

// Instancia global para evitar duplicaciones del objeto QRCode
let globalQrInstance = null;

document.addEventListener("DOMContentLoaded", () => {
    initLoaderAndStorage();
    registerDOMEvents();
    renderDashboard();
});

/**
 * Inicializa el cargador de diseño corporativo y extrae la persistencia local
 */
function initLoaderAndStorage() {
    // Simulación de carga obligatoria premium (entre 2 y 4 segundos)
    setTimeout(() => {
        const loader = document.getElementById("premium-loader");
        const mainContent = document.getElementById("app-main-content");
        
        if (loader) loader.style.opacity = "0";
        setTimeout(() => {
            if (loader) loader.classList.add("hidden");
            if (mainContent) mainContent.classList.remove("hidden");
        }, 600);
    }, 2500);

    // Carga de LocalStorage
    const storedData = localStorage.getItem("MYS_SISTEMAS_STORAGE");
    if (storedData) {
        try {
            appState = JSON.parse(storedData);
            if (!appState.orders) appState.orders = [];
            if (!appState.historyLog) appState.historyLog = [];
            if (!appState.config) appState.config = { lastSequence: 0, currentYear: 2026 };
        } catch (e) {
            console.error("Error al parsear base de datos local. Reestructurando.", e);
        }
    } else {
        /**seedDemoData();*/
    }
}

/**
 * Inserta registros iniciales para poblar el Dashboard de forma limpia
 */
function seedDemoData() {
    appState.orders = [
        { id: "MYS-2026-0001", cliente: "Carlos Mendoza", celular: "987654321", documento: "45874125", servicio: "Laptop", problema: "Pantalla azul recurrente y lentitud crítica", prioridad: "Alta", estado: "Reparación", fecha: "2026-06-08 09:30" },
        { id: "MYS-2026-0002", cliente: "Inversiones Alpa RUC", celular: "951753456", documento: "20457812541", servicio: "Impresora", problema: "Error tinta parpadeo y atasco de carro de cabezal", prioridad: "Urgente", estado: "Esperando Repuesto", fecha: "2026-06-09 11:15" },
        { id: "MYS-2026-0003", cliente: "Lucía Fernández", celular: "933445566", documento: "", servicio: "Monitor", problema: "No da imagen, led indicador parpadea", prioridad: "Baja", estado: "Recibido", fecha: "2026-06-10 08:00" }
    ];
    appState.config = { lastSequence: 3, currentYear: 2026 };
    saveToStorage();
}

function saveToStorage() {
    localStorage.setItem("MYS_SISTEMAS_STORAGE", JSON.stringify(appState));
}

/**
 * Vinculación total de disparadores del DOM y Controladores de Eventos
 */
function registerDOMEvents() {
    // Navegación de la barra lateral (Sidebar)
    document.querySelectorAll(".nav-item[data-target]").forEach(button => {
        button.addEventListener("click", (e) => {
            const btn = e.currentTarget;
            const targetSection = btn.getAttribute("data-target");
            
            document.querySelectorAll(".nav-item").forEach(i => i.classList.remove("active"));
            document.querySelectorAll(".content-section").forEach(s => s.classList.remove("active"));
            
            btn.classList.add("active");
            document.getElementById(targetSection).classList.add("active");
            
            // Actualizar el título dinámico de la cabecera corporativa
            const titlesMap = {
                "section-dashboard": "Dashboard Corporativo",
                "section-orders": "Banco Maestro de Órdenes",
                "section-history": "Historial Técnico Auditoría",
                "section-clients": "Directorio Central de Clientes",
                "section-data-management": "Gestión de Respaldos e Integraciones",
                "section-config": "Configuración Global del Sistema"
            };
            document.getElementById("page-title").innerText = titlesMap[targetSection] || "MYS Sistemas";

            if (targetSection === "section-dashboard") renderDashboard();
            if (targetSection === "section-orders") renderOrdersTable(appState.orders);
            if (targetSection === "section-history") renderHistoryTable();
            if (targetSection === "section-clients") renderClientsTable();
        });
    });

    // Colapso de la Sidebar
    document.getElementById("sidebar-toggle").addEventListener("click", () => {
        document.getElementById("sidebar").classList.toggle("collapsed");
    });

    // Filtros interactivos rápidos basados en los Contenedores Estadísticos (Cards)
    document.querySelectorAll(".stat-card").forEach(card => {
        card.addEventListener("click", () => {
            const filterValue = card.getAttribute("data-filter");
            document.querySelector('[data-target="section-orders"]').click();
            if (filterValue === "Todos") {
                renderOrdersTable(appState.orders);
            } else {
                const filtered = appState.orders.filter(o => o.estado.toLowerCase() === filterValue.toLowerCase());
                renderOrdersTable(filtered);
            }
        });
    });

    // Controladores de Modales
    document.getElementById("btn-open-register-modal").addEventListener("click", () => {
        openUpsertModal();
    });
    document.getElementById("btn-close-form-modal").addEventListener("click", closeUpsertModal);
    document.getElementById("btn-cancel-form-modal").addEventListener("click", closeUpsertModal);
    document.getElementById("btn-close-view-modal").addEventListener("click", () => {
        document.getElementById("modal-view-order").classList.remove("open");
    });

    // Manejo de chips de sugerencias según selección de Tipo de Servicio
    document.getElementById("inp-servicio").addEventListener("change", (e) => {
        renderChipsSuggestions(e.target.value);
    });

    // Envío del Formulario (Creación y Modificación)
    document.getElementById("form-upsert-order").addEventListener("submit", handleFormSubmit);

    // Búsqueda en Tiempo Real en el Banco de Órdenes
    document.getElementById("input-search-orders").addEventListener("input", (e) => {
        const val = e.target.value.toLowerCase().trim();
        const filtered = appState.orders.filter(o => 
            o.id.toLowerCase().includes(val) || 
            o.cliente.toLowerCase().includes(val) || 
            o.celular.includes(val)
        );
        renderOrdersTable(filtered);
    });

    // Botones de acción dentro del visualizador de Orden Única
    document.getElementById("btn-view-edit").addEventListener("click", () => {
        const currentCode = document.getElementById("view-lbl-codigo").innerText;
        const targetOrder = appState.orders.find(o => o.id === currentCode);
        document.getElementById("modal-view-order").classList.remove("open");
        if (targetOrder) openUpsertModal(targetOrder);
    });

    document.getElementById("btn-view-print").addEventListener("click", executePrintProcess);
    document.getElementById("btn-view-pdf").addEventListener("click", executeJsPdfGeneration);
    document.getElementById("btn-view-whatsapp").addEventListener("click", executeWhatsAppRedirection);

    // Módulos Externos de Archivos e Importaciones
    document.getElementById("btn-export-json").addEventListener("click", exportSystemToJson);
    document.getElementById("file-import-json").addEventListener("change", importSystemFromJson);
    
    document.querySelectorAll(".btn-export-excel").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const range = e.currentTarget.getAttribute("data-range");
            exportToExcelViaSheetJs(range);
        });
    });

    document.getElementById("btn-purge-storage").addEventListener("click", purgeSystemStorage);
}

/**
 * Renderizado de Indicadores Numéricos y Mini-Gráficos del Dashboard Central
 */
function renderDashboard() {
    const total = appState.orders.length;
    const reparacion = appState.orders.filter(o => o.estado === "Reparación").length;
    const espera = appState.orders.filter(o => o.estado === "Esperando Repuesto").length;
    const listo = appState.orders.filter(o => o.estado === "Listo").length;
    const entregado = appState.orders.filter(o => o.estado === "Entregado").length;

    document.getElementById("stat-total").innerText = total;
    document.getElementById("stat-reparacion").innerText = reparacion;
    document.getElementById("stat-espera").innerText = espera;
    document.getElementById("stat-listo").innerText = listo;
    document.getElementById("stat-entregado").innerText = entregado;

    // Poblar Tabla de Actividad Reciente (Últimos 4 ingresados ordenados por inserción invertida)
    const recentOrders = [...appState.orders].reverse().slice(0, 4);
    const tbody = document.querySelector("#table-recent tbody");
    tbody.innerHTML = "";

    if (recentOrders.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">No existen registros en el sistema.</td></tr>`;
    } else {
        recentOrders.forEach(o => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td><strong class="text-blue">${o.id}</strong></td>
                <td>${escapeHtml(o.cliente)}</td>
                <td><span class="text-gold">${o.servicio}</span></td>
                <td><span class="badge badge-${o.prioridad.toLowerCase()}">${o.prioridad}</span></td>
                <td><span class="badge-state state-${getCleanStateClass(o.estado)}">${o.estado}</span></td>
                <td>
                    <button class="btn btn-blue btn-action-table" onclick="viewSingleOrder('${o.id}')"><i class="fa-solid fa-eye"></i></button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    // Cálculo y Renderizado de Mini Gráficos de Distribución de Carga
    let countPC = appState.orders.filter(o => o.servicio === "Laptop" || o.servicio === "Computadora").length;
    let countPrint = appState.orders.filter(o => o.servicio === "Impresora" || o.servicio === "Monitor").length;
    let countSrv = total - (countPC + countPrint);

    let pctPC = total > 0 ? (countPC / total) * 100 : 0;
    let pctPrint = total > 0 ? (countPrint / total) * 100 : 0;
    let pctSrv = total > 0 ? (countSrv / total) * 100 : 0;

    document.getElementById("chart-pc-bar").style.width = `${pctPC}%`;
    document.getElementById("chart-print-bar").style.width = `${pctPrint}%`;
    document.getElementById("chart-srv-bar").style.width = `${pctSrv}%`;
}

/**
 * Renderizado General del Banco Maestro de Órdenes con paginación implícita por DOM
 */
function renderOrdersTable(dataList) {
    const tbody = document.querySelector("#table-orders-main tbody");
    tbody.innerHTML = "";

    if (dataList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; color:var(--text-muted);">Ninguna orden coincide con los criterios de búsqueda o filtrado.</td></tr>`;
        return;
    }

    dataList.forEach(o => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><strong class="text-blue">${o.id}</strong></td>
            <td><strong>${escapeHtml(o.cliente)}</strong></td>
            <td>${escapeHtml(o.celular)}</td>
            <td><span class="text-gold">${o.servicio}</span></td>
            <td style="max-width:200px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${escapeHtml(o.problema)}">${escapeHtml(o.problema)}</td>
            <td>
                <select class="select-table-state state-${getCleanStateClass(o.estado)}" onchange="updateOrderStatusInline('${o.id}', this.value)">
                    <option value="Recibido" ${o.estado==='Recibido'?'selected':''}>Recibido</option>
                    <option value="Diagnóstico" ${o.estado==='Diagnóstico'?'selected':''}>Diagnóstico</option>
                    <option value="Reparación" ${o.estado==='Reparación'?'selected':''}>Reparación</option>
                    <option value="Esperando Repuesto" ${o.estado==='Esperando Repuesto'?'selected':''}>Esperando Repuesto</option>
                    <option value="Listo" ${o.estado==='Listo'?'selected':''}>Listo</option>
                    <option value="Entregado" ${o.estado==='Entregado'?'selected':''}>Entregado</option>
                </select>
            </td>
            <td><span class="badge badge-${o.prioridad.toLowerCase()}">${o.prioridad}</span></td>
            <td style="font-size:0.8rem; color:var(--text-muted);">${o.fecha}</td>
            <td>
                <button class="btn btn-blue btn-action-table" onclick="viewSingleOrder('${o.id}')" title="Ver Orden Completa"><i class="fa-solid fa-eye"></i></button>
                <button class="btn btn-secondary btn-action-table" onclick="triggerInlineEdit('${o.id}')" title="Editar"><i class="fa-solid fa-pen-to-square"></i></button>
                <button class="btn btn-danger btn-action-table" onclick="deleteOrderData('${o.id}')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

/**
 * Renderizado del historial de auditoría de ítems entregados
 */
function renderHistoryTable() {
    const tbody = document.querySelector("#table-history tbody");
    tbody.innerHTML = "";
    const historyData = appState.orders.filter(o => o.estado === "Entregado");

    if (historyData.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">No hay servicios archivados bajo el estado 'Entregado'.</td></tr>`;
        return;
    }

    historyData.forEach(o => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><span class="text-muted">${o.id}</span></td>
            <td>${escapeHtml(o.cliente)}</td>
            <td>${o.servicio}</td>
            <td>${o.fecha}</td>
            <td><span class="badge-state state-entregado"><i class="fa-solid fa-circle-check"></i> Archivado</span></td>
        `;
        tbody.appendChild(tr);
    });
}

/**
 * Renderizado del Directorio de Clientes Únicos con consolidación cruzada de KPIs
 */
function renderClientsTable() {
    const tbody = document.querySelector("#table-clients tbody");
    tbody.innerHTML = "";

    // Agrupación de métricas de clientes basados en el celular como ID único de contacto
    const mapClients = {};
    appState.orders.forEach(o => {
        const key = o.celular.trim();
        if (!mapClients[key]) {
            mapClients[key] = {
                nombre: o.cliente,
                documento: o.documento || "No especificado",
                count: 0
            };
        }
        mapClients[key].count += 1;
    });

    const keys = Object.keys(mapClients);
    if (keys.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:var(--text-muted);">No hay clientes registrados en el sistema.</td></tr>`;
        return;
    }

    keys.forEach(k => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><strong>${escapeHtml(mapClients[k].nombre)}</strong></td>
            <td><span class="text-blue">${k}</span></td>
            <td>${escapeHtml(mapClients[k].documento)}</td>
            <td><span class="badge badge-media">${mapClients[k].count} Órdenes</span></td>
        `;
        tbody.appendChild(tr);
    });
}

/**
 * Generador de Micro Chips de Recomendación Inteligente Basada en el Tipo de Servicio
 */
function renderChipsSuggestions(serviceType) {
    const container = document.getElementById("container-chips-suggestions");
    container.innerHTML = "";
    
    const suggestions = smartFailsDictionary[serviceType] || [];
    suggestions.forEach(text => {
        const span = document.createElement("span");
        span.className = "chip";
        span.innerText = text;
        span.addEventListener("click", () => {
            const txtArea = document.getElementById("inp-problema");
            if (txtArea.value.trim() === "") {
                txtArea.value = text;
            } else {
                txtArea.value += `, ${text}`;
            }
        });
        container.appendChild(span);
    });
}

/**
 * Controladores de Visibilidad del Formulario Maestro (Upsert Modal)
 */
function openUpsertModal(editData = null) {
    const form = document.getElementById("form-upsert-order");
    form.reset();
    document.getElementById("container-chips-suggestions").innerHTML = "";

    if (editData) {
        document.getElementById("modal-form-title").innerText = `Modificar Orden Operativa: ${editData.id}`;
        document.getElementById("form-edit-id").value = editData.id;
        document.getElementById("inp-nombre").value = editData.cliente;
        document.getElementById("inp-celular").value = editData.celular;
        document.getElementById("inp-doc").value = editData.documento || "";
        document.getElementById("inp-servicio").value = editData.servicio;
        renderChipsSuggestions(editData.servicio);
        document.getElementById("inp-problema").value = editData.problema;
        document.getElementById("inp-prioridad").value = editData.prioridad;
        document.getElementById("inp-estado").value = editData.estado;
    } else {
        document.getElementById("modal-form-title").innerText = "Registrar Nueva Orden de Servicio";
        document.getElementById("form-edit-id").value = "";
    }
    
    document.getElementById("modal-order-form").classList.add("open");
}

function closeUpsertModal() {
    document.getElementById("modal-order-form").classList.remove("open");
}

/**
 * Orquestador de Registro y Modificación Estructural de Órdenes
 */
function handleFormSubmit(e) {
    e.preventDefault();

    const editId = document.getElementById("form-edit-id").value;
    const nombre = document.getElementById("inp-nombre").value.trim();
    const celular = document.getElementById("inp-celular").value.trim();
    const documento = document.getElementById("inp-doc").value.trim();
    const servicio = document.getElementById("inp-servicio").value;
    const problema = document.getElementById("inp-problema").value.trim();
    const prioridad = document.getElementById("inp-prioridad").value;
    const estado = document.getElementById("inp-estado").value;

    if (editId) {
        // Lógica de Modificación
        const idx = appState.orders.findIndex(o => o.id === editId);
        if (idx !== -1) {
            appState.orders[idx].cliente = nombre;
            appState.orders[idx].celular = celular;
            appState.orders[idx].documento = documento;
            appState.orders[idx].servicio = servicio;
            appState.orders[idx].problema = problema;
            appState.orders[idx].prioridad = prioridad;
            appState.orders[idx].estado = estado;
        }
    } else {
        // Lógica de Creación: Formato Consecutivo Obligatorio Sin Colisiones MYS-2026-XXXX
        appState.config.lastSequence += 1;
        const newSeqStr = String(appState.config.lastSequence).padStart(4, "0");
        const generatedId = `MYS-${appState.config.currentYear}-${newSeqStr}`;

        // Obtener estampa de tiempo formateada
        const now = new Date();
        const dateStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")} ${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;

        const newOrder = {
            id: generatedId,
            cliente: nombre,
            celular: celular,
            documento: documento,
            servicio: servicio,
            problema: problema,
            prioridad: prioridad,
            estado: estado,
            fecha: dateStr
        };
        appState.orders.push(newOrder);
    }

    saveToStorage();
    closeUpsertModal();
    
    // Sincronizar sección activa del DOM de forma inmediata
    const activeSection = document.querySelector(".content-section.active").id;
    if (activeSection === "section-dashboard") renderDashboard();
    if (activeSection === "section-orders") renderOrdersTable(appState.orders);

    Swal.fire({
        title: 'Operación Exitosa',
        text: 'Los datos fueron consolidados correctamente en el almacenamiento del sistema.',
        icon: 'success',
        confirmButtonColor: '#C8A55A'
    });
}

/**
 * Actualización Rápida de Estados directamente en las Filas del Grid Maestro
 */
function updateOrderStatusInline(id, newStatus) {
    const target = appState.orders.find(o => o.id === id);
    if (target) {
        target.estado = newStatus;
        saveToStorage();
        // Disparar alertas no intrusivas para conservar el enfoque UX/UI premium
        const Toast = Swal.mixin({
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2000,
            timerProgressBar: true
        });
        Toast.fire({
            icon: 'success',
            title: `Orden ${id} actualizada a: ${newStatus}`
        });
    }
}

/**
 * Eliminación de Órdenes con Confirmación Segura
 */
function deleteOrderData(id) {
    Swal.fire({
        title: '¿Está seguro de eliminar esta orden?',
        text: `Esta acción removerá el registro ${id} de forma definitiva.`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#EF4444',
        cancelButtonColor: '#334155',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    }).then((result) => {
        if (result.isConfirmed) {
            appState.orders = appState.orders.filter(o => o.id !== id);
            saveToStorage();
            renderOrdersTable(appState.orders);
            Swal.fire('Eliminado', 'La orden ha sido purgada.', 'success');
        }
    });
}

function triggerInlineEdit(id) {
    const order = appState.orders.find(o => o.id === id);
    if (order) openUpsertModal(order);
}

/**
 * MÓDULO INTERACTIVO DE VISUALIZACIÓN COMPLETA CON MOTOR DE CÁLCULO DE CÓDIGOS QR REALES
 */
function viewSingleOrder(id) {
    const order = appState.orders.find(o => o.id === id);
    if (!order) return;

    // Poblar campos de texto del modal de visualización
    document.getElementById("view-lbl-codigo").innerText = order.id;
    document.getElementById("view-lbl-cliente").innerText = order.cliente;
    document.getElementById("view-lbl-celular").innerText = order.celular;
    document.getElementById("view-lbl-documento").innerText = order.documento || "No Registrado";
    document.getElementById("view-lbl-servicio").innerText = order.servicio;
    document.getElementById("view-lbl-problema").innerText = order.problema;
    document.getElementById("view-lbl-prioridad").innerText = order.prioridad;
    document.getElementById("view-lbl-estado").innerText = order.estado;
    document.getElementById("view-lbl-fecha").innerText = order.fecha;

    // Purga de contenedores anteriores para evitar apilamiento de Canvas porQRCodejs
    const qrContainer = document.getElementById("qrcode-container-render");
    qrContainer.innerHTML = "";

    // Generación dinámica y en tiempo real del objeto QR nativo
    // Se concatena la información clave en un string estructurado para lectura rápida por escáneres físicos
    const payloadData = `SISTEMA MYS\nORDEN: ${order.id}\nCLIENTE: ${order.cliente}\nSERVICIO: ${order.servicio}\nESTADO: ${order.estado}`;
    
    globalQrInstance = new QRCode(qrContainer, {
        text: payloadData,
        width: 130,
        height: 130,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
    });

    // Abrir el modal controlado por clases fluidas CSS3
    document.getElementById("modal-view-order").classList.add("open");
}

/**
 * SISTEMA INTEGRADO DE IMPRESIÓN FÍSICA SIN VENTANAS EN BLANCO
 */
function executePrintProcess() {
    const currentCode = document.getElementById("view-lbl-codigo").innerText;
    const order = appState.orders.find(o => o.id === currentCode);
    if (!order) return;

    // Localizar el nodo aislado del DOM configurado bajo reglas CSS @media print
    const printIsolatedArea = document.getElementById("print-isolated-dom");
    printIsolatedArea.innerHTML = "";

    // Clonar la estructura del ticket en el entorno de visualización forzada de impresión
    const ticketCloneHTML = `
        <div class="ticket-brand">MYS SISTEMAS</div>
        <div class="ticket-subbrand">Sistema Inteligente de Servicio Técnico</div>
        <div class="ticket-code-badge">${order.id}</div>
        <hr class="ticket-divider">
        <div class="detail-row"><strong>Cliente:</strong> ${escapeHtml(order.cliente)}</div>
        <div class="detail-row"><strong>Celular:</strong> ${escapeHtml(order.celular)}</div>
        <div class="detail-row"><strong>Documento:</strong> ${escapeHtml(order.documento || 'No Registrado')}</div>
        <div class="detail-row"><strong>Servicio/Equipo:</strong> ${order.servicio}</div>
        <div class="detail-row"><strong>Problema:</strong> ${escapeHtml(order.problema)}</div>
        <div class="detail-row"><strong>Prioridad:</strong> ${order.prioridad}</div>
        <div class="detail-row"><strong>Estado:</strong> ${order.estado}</div>
        <div class="detail-row"><strong>Fecha de Ingreso:</strong> ${order.fecha}</div>
        <hr class="ticket-divider">
        <div class="ticket-qr-section">
            <p style="font-size:10px; margin-bottom:10px;">Código QR de Verificación de Servicio</p>
            <div id="print-isolated-qr-target" class="qrcode-wrapper-box"></div>
        </div>
    `;
    printIsolatedArea.innerHTML = ticketCloneHTML;

    // Renderizar un segundo QR idéntico de forma directa síncrona en el nodo de impresión aislado
    const payloadData = `SISTEMA MYS\nORDEN: ${order.id}\nCLIENTE: ${order.cliente}\nSERVICIO: ${order.servicio}\nESTADO: ${order.estado}`;
    new QRCode(document.getElementById("print-isolated-qr-target"), {
        text: payloadData,
        width: 140,
        height: 140,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
    });

    // Pequeño retardo asíncrono para asegurar que el motor gráfico de QRCodeJS dibuje las líneas sobre el canvas
    setTimeout(() => {
        window.print();
    }, 350);
}

/**
 * SISTEMA DE EXPORTACIÓN Y CONVERSIÓN VECTORIAL A PDF MEDIANTE jspdf Y CAPTURA BASE64
 */
function executeJsPdfGeneration() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
        orientation: "p",
        unit: "mm",
        format: "a4"
    });

    const currentCode = document.getElementById("view-lbl-codigo").innerText;
    const order = appState.orders.find(o => o.id === currentCode);
    if (!order) return;

    // Extracción segura del canvas del código QR actual del modal abierto
    const qrCanvas = document.querySelector("#qrcode-container-render canvas");
    if (!qrCanvas) {
        Swal.fire("Error gráfico", "El código QR no se ha terminado de procesar en el Canvas. Reintente.", "error");
        return;
    }
    // Conversión de matriz de pixeles a cadena base64 legible por el motor pdf interno
    const qrImageBase64 = qrCanvas.toDataURL("image/jpeg", 1.0);

    // Maquetación Premium Estructural en PDF
    doc.setFillColor(15, 23, 46); // Fondo Corporativo Dark #0F172A
    doc.rect(0, 0, 210, 297, "F");

    // Tarjeta de Contenedor de Información Principal
    doc.setFillColor(30, 41, 59); // Panel #1E293B
    doc.roundedRect(15, 15, 180, 267, 4, 4, "F");

    // Cabecera e Identidad de Marca
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(200, 165, 90); // Dorado Premium #C8A55A
    doc.text("MYS SISTEMAS", 25, 32);

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(203, 213, 225); // Gris elegante #CBD5E1
    doc.text("Sistema Inteligente de Servicio Técnico Especializado", 25, 38);

    // Badge del Código de Orden
    doc.setFillColor(56, 189, 248); // Azul Tecnológico #38BDF8
    doc.roundedRect(135, 22, 50, 10, 2, 2, "F");
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 46); // Texto oscuro invertido
    doc.text(order.id, 144, 28.5);

    // Línea divisoria decorativa
    doc.setDrawColor(255, 255, 255, 0.08);
    doc.line(25, 46, 185, 46);

    // Bloque Informativo de la Orden
    doc.setFontSize(11);
    let currentY = 58;
    const itemsData = [
        { label: "Cliente Asociado:", val: order.cliente },
        { label: "Número Telefónico Celular:", val: order.celular },
        { label: "Documento de Identidad:", val: order.documento || "No Especificado" },
        { label: "Categoría del Servicio Técnico:", val: order.servicio },
        { label: "Descripción de la Falla:", val: order.problema },
        { label: "Prioridad Asignada:", val: order.prioridad },
        { label: "Estado Actual en Taller:", val: order.estado },
        { label: "Fecha y Hora de Ingreso:", val: order.fecha }
    ];

    itemsData.forEach(row => {
        doc.setFont("Helvetica", "bold");
        doc.setTextColor(200, 165, 90);
        doc.text(row.label, 25, currentY);
        
        doc.setFont("Helvetica", "normal");
        doc.setTextColor(248, 250, 252); // Texto Blanco F8FAFC
        
        // Manejo de multilínea automatizado para textos extremadamente largos como la falla técnica
        if(row.label === "Descripción de la Falla:") {
            const splitProblem = doc.splitTextToSize(row.val, 110);
            doc.text(splitProblem, 80, currentY);
            currentY += (splitProblem.length * 5);
        } else {
            doc.text(String(row.val), 80, currentY);
            currentY += 10;
        }
    });

    // Inserción síncrona del código QR procesado directamente en el flujo PDF
    doc.line(25, currentY + 4, 185, currentY + 4);
    doc.setFont("Helvetica", "bold");
    doc.setTextColor(200, 165, 90);
    doc.text("Código de Auditoría Corporativa QR:", 25, currentY + 16);
    
    // Inyección de imagen en las coordenadas calculadas
    doc.addImage(qrImageBase64, "JPEG", 135, currentY + 10, 45, 45);

    // Firma/Pie de página institucional
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184);
    doc.text("MYS Sistemas S.A.C. - Documento de control interno de taller informático año 2026.", 25, 272);

    // Descarga nativa en navegador de escritorio o móvil sin buffers nulos
    doc.save(`Ficha_Servicio_${order.id}.pdf`);
}

/**
 * INTEGRACIÓN EXTERNA REDIRECCIÓN DIRECTA A WHATSAPP WEB / APP
 */
function executeWhatsAppRedirection() {
    const currentCode = document.getElementById("view-lbl-codigo").innerText;
    const order = appState.orders.find(o => o.id === currentCode);
    if (!order) return;

    // Sanitización del formato telefónico estándar de Sudamérica
    let phone = order.celular.replace(/\s+/g, '');
    if(!phone.startsWith("51") && phone.length === 9) {
        phone = "51" + phone; // Prefijo Perú por defecto para consistencia local
    }

    const message = `Estimado(a) *${order.cliente}*, le saludamos de *MYS SISTEMAS*. Le informamos sobre el estatus de su orden *${order.id}* correspondiente a su equipo/servicio (*${order.servicio}*). El estado actual es: *${order.estado}*. Cualquier consulta técnica adicional, responda a este canal de atención corporativa. Gracias.`;
    const encodedText = encodeURIComponent(message);
    const externalUrl = `https://api.whatsapp.com/send?phone=${phone}&text=${encodedText}`;

    window.open(externalUrl, "_blank");
}

/**
 * MÓDULO INTEGRADO SHEETJS (EXCEL EXPORT COMPATIBLE CON FILTROS DE TIEMPO)
 */
function exportToExcelViaSheetJs(rangeType) {
    if (appState.orders.length === 0) {
        Swal.fire("Sin Registros", "No hay filas que exportar en la base de datos.", "info");
        return;
    }

    let targetData = [];
    const now = new Date();

    if (rangeType === "todo") {
        targetData = appState.orders;
    } else {
        targetData = appState.orders.filter(o => {
            if (!o.fecha) return false;
            // Extracción nativa robusta de string formato YYYY-MM-DD
            const parts = o.fecha.split(" ")[0].split("-");
            const orderDate = new Date(parts[0], parts[1] - 1, parts[2]);
            
            if (rangeType === "hoy") {
                return orderDate.toDateString() === now.toDateString();
            } else if (rangeType === "semana") {
                const diffTime = Math.abs(now - orderDate);
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                return diffDays <= 7;
            }
            return true;
        });
    }

    if (targetData.length === 0) {
        Swal.fire("Sin Coincidencias", `No se detectaron órdenes registradas para el rango de tiempo solicitado: [${rangeType.toUpperCase()}].`, "info");
        return;
    }

    // Normalización de llaves estructurales para visualización limpia en Excel
    const rowsExcel = targetData.map(o => ({
        "Código de Servicio": o.id,
        "Nombre del Cliente": o.cliente,
        "Celular de Contacto": o.celular,
        "Documento Identidad": o.documento || "N/A",
        "Tipo de Equipo / Servicio": o.servicio,
        "Descripción del Problema Técnico": o.problema,
        "Prioridad de Atención": o.prioridad,
        "Estado Operativo": o.estado,
        "Fecha de Registro": o.fecha
    }));

    // Orquestación SheetJS binaria
    const worksheet = XLSX.utils.json_to_sheet(rowsExcel);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Reporte MYS Órdenes");
    
    // Generación del archivo en buffer de descarga directa
    XLSX.writeFile(workbook, `MYS_SISTEMAS_REPORTE_${rangeType.toUpperCase()}_2026.xlsx`);
}

/**
 * MÓDULO DE SEGURIDAD: RESPALDO JSON COMPLETO (EXPORTACIÓN Y DEPURACIÓN)
 */
function exportSystemToJson() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(appState, null, 4));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `BBDD_MYS_SISTEMAS_RESPALDO_2026.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
}

/**
 * RESTAURACIÓN MAESTRA DE ARCHIVOS JSON DE RESPALDO (IMPORTACIÓN)
 */
function importSystemFromJson(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(evt) {
        try {
            const parsedData = JSON.parse(evt.target.result);
            if (parsedData && parsedData.orders && Array.isArray(parsedData.orders)) {
                appState = parsedData;
                saveToStorage();
                
                Swal.fire({
                    title: 'Base de Datos Restaurada',
                    text: 'Se han importado con éxito todas las estructuras de órdenes e historiales.',
                    icon: 'success',
                    confirmButtonColor: '#C8A55A'
                });

                // Forzar actualización total del DOM según la pestaña activa
                document.querySelector('.nav-item.active').click();
            } else {
                Swal.fire("Estructura Inválida", "El archivo JSON no posee la firma estructural nativa del sistema MYS.", "error");
            }
        } catch (err) {
            Swal.fire("Error crítico", "No se pudo interpretar el archivo cargado. Verifique que sea un JSON válido.", "error");
        }
    };
    reader.readAsText(file);
    // Limpiar input para disparar eventos en cargas consecutivas del mismo archivo
    e.target.value = ""; 
}

/**
 * Purga de almacenamiento local
 */
function purgeSystemStorage() {
    Swal.fire({
        title: '¿Está completamente seguro?',
        text: "Se borrarán de forma irreversible todas las órdenes, configuraciones y datos guardados.",
        icon: 'danger',
        showCancelButton: true,
        confirmButtonColor: '#DC2626',
        cancelButtonColor: '#475569',
        confirmButtonText: 'Sí, borrar todo',
        cancelButtonText: 'Cancelar'
    }).then((result) => {
        if (result.isConfirmed) {
            localStorage.removeItem("MYS_SISTEMAS_STORAGE");
            appState = { orders: [], historyLog: [], config: { lastSequence: 0, currentYear: 2026 } };
            /**seedDemoData();*/
            document.querySelector('[data-target="section-dashboard"]').click();
            Swal.fire('Storage Purgado', 'El sistema ha reiniciado a los valores base corporativos.', 'success');
        }
    });
}

/**
 * UTILS - Funciones Auxiliares de Sanitización UI y Escalabilidad de Clases
 */
function getCleanStateClass(stateText) {
    const map = {
        "Recibido": "recibido",
        "Diagnóstico": "diagnostico",
        "Reparación": "reparacion",
        "Esperando Repuesto": "repuesto",
        "Listo": "listo",
        "Entregado": "entregado"
    };
    return map[stateText] || "recibido";
}

function escapeHtml(text) {
    if (!text) return "";
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}