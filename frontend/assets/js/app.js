
/* ==========================================
   DOCUAI - APPLICATION
   ========================================== */

const API_URL = "https://docuai-aag4.onrender.com";

const MAX_FILE_SIZE = 15 * 1024 * 1024;
const MAX_ANALYSIS_LENGTH = 30000;


// ==========================================
// APPLICATION STATE
// ==========================================

const state = {
    selectedFile: null,
    documentText: "",
    documentName: "",
    uploaded: false,
    analyzing: false,
    asking: false
};


// ==========================================
// DOM ELEMENTS
// ==========================================

const elements = {
    fileInput: document.getElementById("fileInput"),
    selectFileBtn: document.getElementById("selectFileBtn"),
    uploadBtn: document.getElementById("uploadBtn"),
    removeFileBtn: document.getElementById("removeFileBtn"),
    clearBtn: document.getElementById("clearBtn"),

    dropZone: document.getElementById("dropZone"),
    fileInfo: document.getElementById("fileInfo"),
    fileName: document.getElementById("fileName"),
    fileDetails: document.getElementById("fileDetails"),
    fileIcon: document.getElementById("fileIcon"),

    previewSection: document.getElementById("previewSection"),
    documentPreview: document.getElementById("documentPreview"),
    previewCount: document.getElementById("previewCount"),

    progressContainer: document.getElementById("progressContainer"),
    progressBar: document.getElementById("progressBar"),
    progressText: document.getElementById("progressText"),

    documentName: document.getElementById("documentName"),
    characterCount: document.getElementById("characterCount"),
    analysisStatus: document.getElementById("analysisStatus"),

    analysisPlaceholder: document.getElementById("analysisPlaceholder"),
    analysisResults: document.getElementById("analysisResults"),
    analyzeBtn: document.getElementById("analyzeBtn"),

    summaryResult: document.getElementById("summaryResult"),
    keywordsResult: document.getElementById("keywordsResult"),
    conceptsResult: document.getElementById("conceptsResult"),
    datesResult: document.getElementById("datesResult"),
    namesResult: document.getElementById("namesResult"),
    importantDataResult: document.getElementById("importantDataResult"),

    chatContainer: document.getElementById("chatContainer"),
    chatForm: document.getElementById("chatForm"),
    questionInput: document.getElementById("questionInput"),
    sendQuestionBtn: document.getElementById("sendQuestionBtn"),

    serverStatus: document.getElementById("serverStatus"),
    aiStatus: document.getElementById("aiStatus"),
    aiStatusDot: document.getElementById("aiStatusDot"),

    notificationToast: document.getElementById("notificationToast"),
    toastTitle: document.getElementById("toastTitle"),
    toastMessage: document.getElementById("toastMessage"),

    sidebar: document.getElementById("sidebar"),
    menuToggle: document.getElementById("menuToggle")
};


// ==========================================
// UTILITIES
// ==========================================

function showNotification(message, type = "success") {

    elements.toastTitle.textContent =
        type === "error" ? "Error DOCUAI" : "DOCUAI";

    elements.toastMessage.textContent = message;

    const toast = bootstrap.Toast.getOrCreateInstance(
        elements.notificationToast,
        { delay: 4000 }
    );

    toast.show();
}


function formatSize(bytes) {

    if (bytes < 1024) {
        return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(2)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}


function setLoading(button, loading, originalText) {

    button.disabled = loading;

    button.innerHTML = loading
        ? '<span class="spinner-border spinner-border-sm me-2"></span>Procesando...'
        : originalText;
}


async function requestAPI(endpoint, options = {}) {

    const response = await fetch(`${API_URL}${endpoint}`, options);

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error("El servidor devolvió una respuesta inválida.");
    }

    if (!response.ok) {

        const message = Array.isArray(data.detail)
            ? data.detail.map(error => error.msg).join(", ")
            : data.detail || "Error en la solicitud.";

        throw new Error(message);
    }

    return data;
}


// ==========================================
// SERVER STATUS
// ==========================================

async function checkServerStatus() {

    try {

        const data = await requestAPI("/api/health");

        elements.serverStatus.textContent =
            data.status === "online" ? "Conectado" : "Desconectado";

    } catch {

        elements.serverStatus.textContent = "Sin conexión";

    }
}


async function checkAIStatus() {

    try {

        const data = await requestAPI("/api/analysis/ai/status");

        elements.aiStatus.textContent = data.configured
            ? "Gemini configurado"
            : "API Key pendiente";

        elements.aiStatusDot.style.background =
            data.configured ? "#16a477" : "#e6a23c";

    } catch {

        elements.aiStatus.textContent = "No disponible";
        elements.aiStatusDot.style.background = "#e65b69";

    }
}


// ==========================================
// FILE SELECTION
// ==========================================

function selectFile(file) {

    if (!file) return;

    const extension = file.name.split(".").pop().toLowerCase();

    if (!["pdf", "txt"].includes(extension)) {

        showNotification(
            "Solo se permiten archivos PDF y TXT.",
            "error"
        );

        return;
    }

    if (file.size === 0) {

        showNotification(
            "El archivo está vacío.",
            "error"
        );

        return;
    }

    if (file.size > MAX_FILE_SIZE) {

        showNotification(
            "El archivo supera el límite de 15 MB.",
            "error"
        );

        return;
    }

    state.selectedFile = file;
    state.documentText = "";
    state.documentName = file.name;
    state.uploaded = false;

    elements.fileName.textContent = file.name;

    elements.fileDetails.textContent =
        `${formatSize(file.size)} · ${extension.toUpperCase()}`;

    elements.fileIcon.innerHTML = extension === "pdf"
        ? '<i class="bi bi-file-earmark-pdf"></i>'
        : '<i class="bi bi-file-earmark-text"></i>';

    elements.fileInfo.classList.remove("hidden");

    elements.uploadBtn.disabled = false;
    elements.analyzeBtn.disabled = true;

    elements.documentName.textContent = file.name;
    elements.characterCount.textContent = "0";
    elements.analysisStatus.textContent = "Pendiente";

    elements.previewSection.classList.add("hidden");

    elements.analysisResults.classList.add("hidden");
    elements.analysisPlaceholder.classList.remove("hidden");

    elements.chatContainer.innerHTML = `
        <div class="welcome-message">
            <div class="chat-avatar">
                <i class="bi bi-robot"></i>
            </div>
            <div class="chat-bubble">
                <strong>Documento seleccionado</strong>
                <p>Procesa el documento para comenzar a conversar.</p>
            </div>
        </div>
    `;

    updateChatAvailability();

    showNotification("Documento seleccionado correctamente.");
}


// ==========================================
// DOCUMENT UPLOAD
// ==========================================

async function uploadDocument() {

    if (!state.selectedFile) return;

    const originalText = '<i class="bi bi-cloud-upload"></i> Procesar documento';

    setLoading(elements.uploadBtn, true, originalText);

    elements.progressContainer.classList.remove("hidden");
    elements.progressBar.style.width = "30%";

    elements.progressText.textContent =
        "Enviando documento al servidor...";

    try {

        const formData = new FormData();

        formData.append("file", state.selectedFile);

        const data = await requestAPI(
            "/api/documents/upload",
            {
                method: "POST",
                body: formData
            }
        );

        if (typeof data.text !== "string" || !data.text.trim()) {
            throw new Error("El servidor no devolvió el texto completo.");
        }

        state.documentText = data.text;
        state.documentName = data.filename;
        state.uploaded = true;

        elements.progressBar.style.width = "100%";
        elements.progressText.textContent = "Documento procesado correctamente.";

        elements.documentName.textContent = data.filename;

        elements.characterCount.textContent =
            Number(data.characters).toLocaleString("es-PE");

        elements.documentPreview.textContent = data.preview;

        elements.previewCount.textContent =
            `${data.characters.toLocaleString("es-PE")} caracteres`;

        elements.previewSection.classList.remove("hidden");

        elements.analysisStatus.textContent = "Listo";

        elements.analyzeBtn.disabled = false;

        updateChatAvailability();

        showNotification("Documento procesado correctamente.");

        if (data.characters > MAX_ANALYSIS_LENGTH) {

            showNotification(
                "El documento supera los 30 000 caracteres admitidos por el análisis actual. Será necesario reducirlo o procesarlo por fragmentos.",
                "error"
            );

            elements.analysisStatus.textContent = "Límite excedido";
            elements.analyzeBtn.disabled = true;

            return;
        }

    } catch (error) {

        showNotification(error.message, "error");

        elements.analysisStatus.textContent = "Error";

    } finally {

        elements.progressBar.style.width = "100%";

        setTimeout(() => {
            elements.progressContainer.classList.add("hidden");
            elements.progressBar.style.width = "0%";
        }, 1200);

        setLoading(elements.uploadBtn, false, originalText);

    }
}


// ==========================================
// ANALYSIS
// ==========================================

function renderList(container, items) {

    container.replaceChildren();

    if (!Array.isArray(items) || items.length === 0) {

        const empty = document.createElement("li");

        empty.className = "empty-result";
        empty.textContent = "No se encontró información.";

        container.appendChild(empty);

        return;
    }

    items.forEach(item => {

        const li = document.createElement("li");

        li.textContent = item;

        container.appendChild(li);

    });
}


function renderKeywords(items) {

    elements.keywordsResult.replaceChildren();

    if (!items || items.length === 0) {

        const empty = document.createElement("span");

        empty.className = "empty-result";
        empty.textContent = "No se identificaron palabras clave.";

        elements.keywordsResult.appendChild(empty);

        return;
    }

    items.forEach(item => {

        const tag = document.createElement("span");

        tag.className = "keyword";
        tag.textContent = item;

        elements.keywordsResult.appendChild(tag);

    });
}


async function analyzeDocument() {

    if (!state.uploaded || state.analyzing) return;

    if (state.documentText.length > MAX_ANALYSIS_LENGTH) {
        showNotification("El documento supera el límite de análisis.", "error");
        return;
    }

    state.analyzing = true;

    const originalText = '<i class="bi bi-stars"></i> Analizar con IA';

    setLoading(elements.analyzeBtn, true, originalText);

    elements.analysisStatus.textContent = "Analizando...";

    const payload = {
        document_text: state.documentText
    };

    try {

        const [summaryResult, insightsResult] = await Promise.allSettled([

            requestAPI("/api/analysis/summary", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            }),

            requestAPI("/api/analysis/insights", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            })

        ]);

        const errors = [];

        if (summaryResult.status === "fulfilled") {

            elements.summaryResult.textContent =
                summaryResult.value.summary;

        } else {

            elements.summaryResult.textContent =
                "No fue posible generar el resumen.";

            errors.push("Resumen");

        }

        if (insightsResult.status === "fulfilled") {

            const insights = insightsResult.value.insights;

            renderKeywords(insights.keywords);
            renderList(elements.conceptsResult, insights.concepts);
            renderList(elements.datesResult, insights.dates);
            renderList(elements.namesResult, insights.names);
            renderList(elements.importantDataResult, insights.important_data);

        } else {

            renderKeywords([]);
            renderList(elements.conceptsResult, []);
            renderList(elements.datesResult, []);
            renderList(elements.namesResult, []);
            renderList(elements.importantDataResult, []);

            errors.push("Información relevante");

        }

        elements.analysisPlaceholder.classList.add("hidden");
        elements.analysisResults.classList.remove("hidden");

        if (errors.length === 0) {

            elements.analysisStatus.textContent = "Completado";

            showNotification("Análisis documental completado.");

        } else {

            elements.analysisStatus.textContent = "Parcial";

            showNotification(
                `No se pudieron completar: ${errors.join(" y ")}.`,
                "error"
            );

        }

    } catch (error) {

        elements.analysisStatus.textContent = "Error";

        showNotification(error.message, "error");

    } finally {

        state.analyzing = false;

        setLoading(elements.analyzeBtn, false, originalText);

    }
}


// ==========================================
// CHAT
// ==========================================

function updateChatAvailability() {

    const enabled =
        state.uploaded &&
        state.documentText.length <= MAX_ANALYSIS_LENGTH;

    elements.questionInput.disabled = !enabled;
    elements.sendQuestionBtn.disabled = !enabled;

    elements.questionInput.placeholder = enabled
        ? "Escribe una pregunta sobre el documento..."
        : "Primero procesa un documento...";
}


function addChatMessage(message, sender) {

    const wrapper = document.createElement("div");

    wrapper.className = `chat-message ${sender}`;

    const avatar = document.createElement("div");

    avatar.className = "chat-avatar";

    avatar.innerHTML = sender === "user"
        ? '<i class="bi bi-person"></i>'
        : '<i class="bi bi-robot"></i>';

    const bubble = document.createElement("div");

    bubble.className = "chat-bubble";
    bubble.textContent = message;

    wrapper.append(avatar, bubble);

    elements.chatContainer.appendChild(wrapper);

    elements.chatContainer.scrollTop =
        elements.chatContainer.scrollHeight;

    return wrapper;
}


async function askQuestion(question) {

    if (
        !state.uploaded ||
        state.asking ||
        state.documentText.length > MAX_ANALYSIS_LENGTH
    ) return;

    state.asking = true;

    const originalText = elements.sendQuestionBtn.innerHTML;

    elements.sendQuestionBtn.disabled = true;
    elements.questionInput.disabled = true;

    addChatMessage(question, "user");

    const loadingMessage = addChatMessage(
        "DOCUAI está analizando tu pregunta...",
        "assistant"
    );

    try {

        const data = await requestAPI(
            "/api/analysis/ask",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    document_text: state.documentText,
                    question: question
                })
            }
        );

        loadingMessage.querySelector(".chat-bubble").textContent =
            data.answer;

    } catch (error) {

        loadingMessage.querySelector(".chat-bubble").textContent =
            `No fue posible responder: ${error.message}`;

    } finally {

        state.asking = false;

        elements.sendQuestionBtn.innerHTML = originalText;

        updateChatAvailability();

        if (state.uploaded) {
            elements.questionInput.focus();
        }

    }
}


// ==========================================
// RESET
// ==========================================

function clearApplication() {

    if (state.analyzing || state.asking) {
        showNotification(
            "Espera a que termine la operación actual.",
            "error"
        );
        return;
    }

    state.selectedFile = null;
    state.documentText = "";
    state.documentName = "";
    state.uploaded = false;

    elements.fileInput.value = "";

    elements.fileInfo.classList.add("hidden");
    elements.previewSection.classList.add("hidden");
    elements.progressContainer.classList.add("hidden");

    elements.analysisResults.classList.add("hidden");
    elements.analysisPlaceholder.classList.remove("hidden");

    elements.uploadBtn.disabled = true;
    elements.analyzeBtn.disabled = true;

    elements.documentName.textContent = "Sin documento";
    elements.characterCount.textContent = "0";
    elements.analysisStatus.textContent = "Pendiente";

    elements.documentPreview.textContent = "";

    elements.summaryResult.textContent = "";

    elements.keywordsResult.replaceChildren();

    [
        elements.conceptsResult,
        elements.datesResult,
        elements.namesResult,
        elements.importantDataResult
    ].forEach(container => container.replaceChildren());

    elements.chatContainer.innerHTML = `
        <div class="welcome-message">
            <div class="chat-avatar">
                <i class="bi bi-robot"></i>
            </div>
            <div class="chat-bubble">
                <strong>¡Hola! Soy DOCUAI.</strong>
                <p>Carga y procesa un documento para comenzar a responder tus preguntas.</p>
            </div>
        </div>
    `;

    elements.questionInput.value = "";

    updateChatAvailability();

    showNotification("Espacio de trabajo limpiado.");

}


// ==========================================
// EVENTS
// ==========================================

elements.selectFileBtn.addEventListener("click", () => {
    elements.fileInput.click();
});


elements.fileInput.addEventListener("change", event => {

    const file = event.target.files[0];

    selectFile(file);

});


elements.removeFileBtn.addEventListener("click", () => {

    if (state.uploaded) {
        clearApplication();
        return;
    }

    state.selectedFile = null;

    elements.fileInput.value = "";
    elements.fileInfo.classList.add("hidden");
    elements.uploadBtn.disabled = true;

    elements.documentName.textContent = "Sin documento";

    showNotification("Documento eliminado.");

});


elements.uploadBtn.addEventListener("click", uploadDocument);


elements.analyzeBtn.addEventListener("click", analyzeDocument);


elements.clearBtn.addEventListener("click", clearApplication);


// Drag and Drop

elements.dropZone.addEventListener("dragover", event => {

    event.preventDefault();

    elements.dropZone.classList.add("drag-over");

});


elements.dropZone.addEventListener("dragleave", () => {

    elements.dropZone.classList.remove("drag-over");

});


elements.dropZone.addEventListener("drop", event => {

    event.preventDefault();

    elements.dropZone.classList.remove("drag-over");

    const file = event.dataTransfer.files[0];

    selectFile(file);

});


elements.chatForm.addEventListener("submit", async event => {

    event.preventDefault();

    const question = elements.questionInput.value.trim();

    if (!question || question.length < 3) {
        showNotification("Escribe una pregunta válida.", "error");
        return;
    }

    if (question.length > 1000) {
        showNotification("La pregunta no puede superar 1000 caracteres.", "error");
        return;
    }

    elements.questionInput.value = "";

    await askQuestion(question);

});


elements.menuToggle.addEventListener("click", () => {

    elements.sidebar.classList.toggle("open");

});


document.querySelectorAll(".nav-item").forEach(link => {

    link.addEventListener("click", () => {

        elements.sidebar.classList.remove("open");

        document.querySelectorAll(".nav-item").forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");

    });

});


// ==========================================
// INITIALIZATION
// ==========================================

async function initializeApp() {

    updateChatAvailability();

    await Promise.all([
        checkServerStatus(),
        checkAIStatus()
    ]);

    console.log("DOCUAI iniciado correctamente.");

}

initializeApp();
