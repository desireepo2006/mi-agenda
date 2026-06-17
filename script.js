const API_URL = 'http://www.raydelto.org/agenda.php';

const contactList = document.getElementById('contact-list');
const contactForm = document.getElementById('contact-form');
const modoBtn = document.getElementById('modo-btn');
const themeIndicator = document.getElementById('theme-indicator');
const stickersBtn = document.getElementById('stickers-btn');
const stickersPanel = document.getElementById('stickers-panel');
const filterBtn = document.getElementById('filter-btn');
const filterPanel = document.getElementById('filter-panel');

let globalContacts = []; 
let draggedStickerClass = '';

// --- FUNCIONES PARA EL LOCAL STORAGE Y STICKERS ---

// Identificador único del contacto
function getContactKey(contacto) {
    return `${contacto.nombre}-${contacto.apellido}-${contacto.telefono}`;
}

// Obtener stickers previos
function getSavedStickers(contactKey) {
    const saved = localStorage.getItem('agenda_stickers');
    if (saved) {
        const allStickers = JSON.parse(saved);
        return allStickers[contactKey] || [];
    }
    return [];
}

function syncStickersToStorage(card, contactKey) {
    const stickersEnTarjeta = card.querySelectorAll('.sticker-placed');
    const arrayStickers = Array.from(stickersEnTarjeta).map(s => {
        return {
            className: s.className.replace(' sticker-placed', '').trim(),
            x: parseFloat(s.style.left),
            y: parseFloat(s.style.top)
        };
    });

    const saved = localStorage.getItem('agenda_stickers');
    let allStickers = saved ? JSON.parse(saved) : {};
    
    allStickers[contactKey] = arrayStickers;
    localStorage.setItem('agenda_stickers', JSON.stringify(allStickers));
}

// Función para darle la habilidad de ser borrado a un sticker con doble click
function hacerStickerBorrable(stickerElement, card, contactKey) {
    stickerElement.title = "Doble clic para borrar"; 
    stickerElement.style.cursor = "pointer"; // Cambia el cursor para indicar que es interactivo

    // Evento de doble clic para eliminar
    stickerElement.addEventListener('dblclick', (e) => {
        e.target.remove(); // Borramos el sticker de la pantalla
        syncStickersToStorage(card, contactKey); // Actualizamos la memoria
    });
}

// --- OBTENER CONTACTOS DE LA API (GET) ---
async function fetchContacts() {
    try {
        const response = await fetch(API_URL);
        const data = await response.json();
        globalContacts = data; 
        renderContacts(globalContacts); 
    } catch (error) {
        console.error("Error al obtener los contactos:", error);
        contactList.innerHTML = '<p>Error al cargar la agenda.</p>';
    }
}

// --- RENDERIZAR LAS TARJETAS EN EL HTML ---
function renderContacts(contacts) {
    contactList.innerHTML = ''; 
    
    contacts.forEach(contacto => {
        const card = document.createElement('div');
        card.className = 'card';
        
        const contactKey = getContactKey(contacto);

        card.innerHTML = `
            <div class="card-header">
                <div class="avatar">
                    <i class="ph ph-user"></i>
                </div>
                <span>${contacto.nombre} ${contacto.apellido}</span>
            </div>
            <div class="card-body">
                <p>Tel: ${contacto.telefono}</p>
            </div>
        `;

        const stickersGuardados = getSavedStickers(contactKey);
        stickersGuardados.forEach(s => {
            const oldSticker = document.createElement('i');
            oldSticker.className = `${s.className} sticker-placed`;
            oldSticker.style.left = `${s.x}px`;
            oldSticker.style.top = `${s.y}px`;
            
            hacerStickerBorrable(oldSticker, card, contactKey);
            
            card.appendChild(oldSticker);
        });

        // DRAG & DROP
        card.addEventListener('dragover', (e) => {
            e.preventDefault(); 
        });

        card.addEventListener('drop', (e) => {
            e.preventDefault();
            if (!draggedStickerClass) return;

            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left - 12;
            const y = e.clientY - rect.top - 12;

            const newSticker = document.createElement('i');
            newSticker.className = `${draggedStickerClass} sticker-placed`;
            newSticker.style.left = `${x}px`;
            newSticker.style.top = `${y}px`;

            hacerStickerBorrable(newSticker, card, contactKey);
            
            card.appendChild(newSticker);
            
            syncStickersToStorage(card, contactKey);
            
            draggedStickerClass = '';
            stickersPanel.classList.add('hidden');
        });

        contactList.appendChild(card);
    });
}

// --- ENVIAR NUEVO CONTACTO A LA API (POST) ---
contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const nuevoContacto = {
        nombre: document.getElementById('nombre').value,
        apellido: document.getElementById('apellido').value,
        telefono: document.getElementById('telefono').value
    };

    try {
        await fetch(API_URL, {
            method: 'POST',
            body: JSON.stringify(nuevoContacto)
        });
        
        contactForm.reset();
        document.getElementById('add-modal').classList.add('hidden');
        fetchContacts(); 
        
    } catch (error) {
        console.error("Error al guardar el contacto:", error);
        alert("Hubo un problema al guardar el contacto.");
    }
});

// --- LÓGICA DE DRAG START (STICKERS) ---
document.querySelectorAll('.sticker-item').forEach(sticker => {
    sticker.addEventListener('dragstart', (e) => {
        draggedStickerClass = e.target.className.replace('sticker-item', '').trim();
    });
});

// --- CONTROL DE MENÚS DESPLEGABLES Y MODALES ---
stickersBtn.addEventListener('click', () => {
    stickersPanel.classList.toggle('hidden');
    filterPanel.classList.add('hidden'); 
});

filterBtn.addEventListener('click', () => {
    filterPanel.classList.toggle('hidden');
    stickersPanel.classList.add('hidden'); 
});

document.getElementById('add-btn').addEventListener('click', () => {
    document.getElementById('add-modal').classList.remove('hidden');
});

document.getElementById('close-modal').addEventListener('click', () => {
    document.getElementById('add-modal').classList.add('hidden');
});

// ---CAMBIO DE MODO (CLARO / OSCURO) ---
modoBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    
    if (document.body.classList.contains('dark-mode')) {
        themeIndicator.innerHTML = '<i class="ph ph-moon"></i>';
    } else {
        themeIndicator.innerHTML = '<i class="ph ph-sun"></i>';
    }
});

// --- LÓGICA DE LOS FILTROS DE ORDENAMIENTO ---
document.getElementById('sort-az').addEventListener('click', () => {
    const sortedAZ = [...globalContacts].sort((a, b) => {
        const nombreA = (a.nombre || "").trim().toLowerCase();
        const nombreB = (b.nombre || "").trim().toLowerCase();
        return nombreA.localeCompare(nombreB);
    });
    renderContacts(sortedAZ);
    filterPanel.classList.add('hidden');
});

document.getElementById('sort-recent').addEventListener('click', () => {
    const sortedRecent = [...globalContacts].reverse();
    renderContacts(sortedRecent);
    filterPanel.classList.add('hidden');
});

document.getElementById('sort-default').addEventListener('click', () => {
    renderContacts(globalContacts);
    filterPanel.classList.add('hidden');
});

// --- INICIALIZACIÓN ---
fetchContacts();