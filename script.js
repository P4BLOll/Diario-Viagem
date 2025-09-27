// ==========================================================
// FUNÇÕES E VARIÁVEIS GLOBAIS DO MAPA (Leaflet/OpenStreetMap)
// ==========================================================

let map = null; // O objeto do mapa Leaflet
let marker = null; // O objeto do marcador Leaflet
const defaultCoords = { lat: -15.7801, lng: -47.9292 }; // Coordenadas padrão (Brasília, Brasil)

/**
 * Função de inicialização do mapa Leaflet. 
 * É chamada manualmente ao abrir o modal do mapa.
 */
function initMapLeaflet() {
    const mapElement = document.getElementById("map-container");
    if (!mapElement) return;

    // Se o mapa já existe, removemos e limpamos as variáveis para evitar conflitos
    if (map) {
        map.remove(); 
        map = null;
        marker = null;
    }
    
    // 1. Inicializa o mapa no container 'map-container'
    map = L.map('map-container').setView([defaultCoords.lat, defaultCoords.lng], 4); 

    // 2. Adiciona a camada de Tiles (OpenStreetMap)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // 3. Adiciona o evento de clique ao mapa para selecionar o local
    map.on("click", (e) => {
        const coords = { lat: e.latlng.lat, lng: e.latlng.lng };
        setMarkerAndSave(coords);
    });
}

/**
 * Função auxiliar para criar/mover o marcador no mapa e salvar as coordenadas 
 * nos campos de input ocultos.
 * @param {object} coords - Um objeto {lat: number, lng: number}
 */
function setMarkerAndSave(coords) {
    const latInput = document.getElementById("latitude");
    const lonInput = document.getElementById("longitude");
    const locText = document.getElementById("loc-text");
    
    if (!latInput || !lonInput || !locText) return;

    // Atualiza/Cria o marcador
    if (marker) {
        marker.setLatLng([coords.lat, coords.lng]);
    } else {
        marker = L.marker([coords.lat, coords.lng], { draggable: true }).addTo(map);
        
        // Evento de arrastar o marcador
        marker.on('dragend', (e) => {
            const dragCoords = e.target.getLatLng();
            setMarkerAndSave({ lat: dragCoords.lat, lng: dragCoords.lng });
        });
    }
    
    // Move o mapa para o marcador
    map.panTo([coords.lat, coords.lng]);

    // Salva as coordenadas nos inputs e atualiza o texto de status
    const latFixed = coords.lat.toFixed(6);
    const lonFixed = coords.lng.toFixed(6);
    
    latInput.value = latFixed;
    lonInput.value = lonFixed;
    locText.textContent = `${latFixed}, ${lonFixed}`;
}

// ==========================================================
// LÓGICA PRINCIPAL DO APLICATIVO (DOM CONTENT LOADED)
// ==========================================================

document.addEventListener("DOMContentLoaded", () => {
    const isVisualizationPage = window.location.pathname.includes("visualizar.html");

    // Seletores dos Modais (apenas usados na página de visualização)
    const imageModal = document.getElementById("image-modal");
    const modalImage = document.getElementById("modal-image");
    const closeModalBtn = document.getElementById("close-modal");

    const confirmModal = document.getElementById("confirm-modal");
    const confirmCancelBtn = document.getElementById("confirm-cancel");
    const confirmDeleteBtn = document.getElementById("confirm-delete");

    let memoryIndexToDelete = null; 

    // --- Funções Comuns e Lógica de Visualização (usadas por visualizar.html) ---

    function carregarMemorias() {
        const entradas = document.getElementById("entradas");
        if (!entradas) return; 

        let memoriesGrid = document.getElementById("memories-grid");
        if (memoriesGrid) {
            memoriesGrid.innerHTML = '';
        }

        const memorias = JSON.parse(localStorage.getItem("memorias")) || [];
        const loadingMessage = document.getElementById("loading-message");
        
        if (loadingMessage) {
            loadingMessage.remove();
        }

        if (memorias.length === 0) {
            const mensagemVazia = document.createElement('p');
            mensagemVazia.className = "text-xl text-gray-400 text-center py-10";
            mensagemVazia.innerHTML = "Nenhuma memória salva ainda. Adicione uma na <a href='index.html' class='text-red-500 hover:text-red-600 font-semibold'>página inicial</a>.";
            if (memoriesGrid) memoriesGrid.appendChild(mensagemVazia);
            return;
        }

        memorias.forEach((m, i) => {
            const rating = parseInt(m.avaliacao) || 0;
            const estrelasVermelhas = "★".repeat(rating); 
            const estrelasCinzas = "★".repeat(5 - rating); 
            const localizacaoTexto = m.latitude && m.longitude 
                ? `Localização: ${m.latitude}, ${m.longitude}`
                : "Localização: Nenhuma";

            const fotoSrc = m.foto 
                ? m.foto 
                : `https://via.placeholder.com/600x400/374151/D1D5DB?text=${m.titulo.replace(/\s/g, '+').substring(0, 15)}`;
            
            const artigo = document.createElement("article");
            artigo.className = "bg-gray-800 rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition duration-500  flex flex-col justify-between border border-gray-700";

            artigo.innerHTML = `
                <img src="${fotoSrc}" alt="Foto de ${m.titulo}" class="w-full h-48 object-cover cursor-zoom-in memory-image" data-full-src="${m.foto || fotoSrc}">
                
                <div class="p-5 flex-grow">
                    <div class="flex justify-between items-start mb-2">
                        <h3 class="text-xl font-bold text-gray-100 truncate">${m.titulo}</h3>
                        <span class="text-xl ml-2">
                            <span class="text-red-500">${estrelasVermelhas}</span>
                            <span class="text-gray-500">${estrelasCinzas}</span>
                        </span>
                    </div>
                    
                    <p class="text-sm text-gray-400 mb-3 border-b pb-3 border-gray-700">
                        <span class="font-medium">Data:</span> ${m.data}
                    </p>

                    <p id="desc-${i}" class="text-gray-300 text-sm mb-4 line-clamp-3 memory-description">
                        ${m.descricao}
                    </p>

                    <div class="text-xs text-gray-500 font-mono flex justify-between items-center mb-4">
                        <span>${localizacaoTexto}</span>
                        <div class="flex space-x-3">
                            <button class="text-red-500 hover:text-red-600 font-semibold transition duration-300 read-more-btn" data-target="desc-${i}">Ler Mais</button>
                        </div>
                    </div>
                </div>

                <div class="p-5 pt-0">
                    <button class="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded w-full transition duration-300 shadow-lg btn-excluir" data-index="${i}">
                        EXCLUIR REGISTRO
                    </button>
                </div>
            `;
            if (memoriesGrid) memoriesGrid.appendChild(artigo);
        });



        document.querySelectorAll(".memory-image").forEach(img => {
            img.addEventListener("click", (e) => {
                const src = e.currentTarget.getAttribute("data-full-src");
                if (src && modalImage && imageModal) {
                    modalImage.src = src;
                    imageModal.classList.remove("hidden");
                }
            });
        });

        document.querySelectorAll(".btn-excluir").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                memoryIndexToDelete = parseInt(e.currentTarget.getAttribute("data-index"), 10);
                if (confirmModal) confirmModal.classList.remove("hidden");
            });
        });
        

        setTimeout(function enableReadMore() {
            document.querySelectorAll(".read-more-btn").forEach(btn => {
                const descEl = document.getElementById(btn.getAttribute("data-target"));
                
                if (descEl) {
                    if (descEl.scrollHeight > descEl.clientHeight) {
                        btn.addEventListener("click", toggleReadMore);
                        btn.classList.remove("hidden"); 
                    } else {
                        btn.classList.add("hidden");
                    }
                }
            });
        }, 100);
    }


    function toggleReadMore(e) {
        const btn = e.currentTarget;
        const targetId = btn.getAttribute("data-target");
        const descriptionEl = document.getElementById(targetId);
        
        if (!descriptionEl) return;

        if (descriptionEl.classList.contains("line-clamp-3")) {
            descriptionEl.classList.remove("line-clamp-3");
            btn.textContent = "Ver Menos";
        } else {
            descriptionEl.classList.add("line-clamp-3");
            btn.textContent = "Ler Mais";
            descriptionEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }

    function excluirMemoria(index) {
        const memorias = JSON.parse(localStorage.getItem("memorias")) || [];
        if (index >= 0 && index < memorias.length) {
            memorias.splice(index, 1);
            localStorage.setItem("memorias", JSON.stringify(memorias));
            carregarMemorias(); 
        }
    }
    
    
    if (closeModalBtn) {
        closeModalBtn.addEventListener("click", () => {
            if (imageModal) imageModal.classList.add("hidden");
        });
    }

    if (confirmCancelBtn) {
        confirmCancelBtn.addEventListener("click", () => {
            if (confirmModal) confirmModal.classList.add("hidden");
            memoryIndexToDelete = null;
        });
    }

    if (confirmDeleteBtn) {
        confirmDeleteBtn.addEventListener("click", () => {
            if (memoryIndexToDelete !== null) {
                excluirMemoria(memoryIndexToDelete);
                memoryIndexToDelete = null;
            }
            if (confirmModal) confirmModal.classList.add("hidden");
        });
    }
    
    [imageModal, confirmModal].forEach(modal => {
        if (modal) {
            modal.addEventListener("click", (e) => {
                if (e.target === modal) {
                    modal.classList.add("hidden");
                    if (modal.id === 'confirm-modal') memoryIndexToDelete = null; 
                }
            });
        }
    });



    if (isVisualizationPage) {
        setTimeout(carregarMemorias, 100); 
    }
    else {
        const form = document.getElementById("form-memoria");
        const btnLocalizacao = document.getElementById("btn-localizacao"); 
        const btnCitacao = document.getElementById("btn-citacao");
        const locText = document.getElementById("loc-text");
        const latInput = document.getElementById("latitude");
        const lonInput = document.getElementById("longitude");
        const fotoArquivoInput = document.getElementById("foto-arquivo");
        
        const mapModal = document.getElementById("map-modal");
        const btnFecharMapa = document.getElementById("btn-fechar-mapa");
        const localQuotes = [
            { q: "O mundo é um livro e quem não viaja lê apenas uma página.", a: "Santo Agostinho" },
            { q: "Viajar é a única coisa que você compra e te deixa mais rico.", a: "Autor Desconhecido" },
            { q: "Viajar: primeiro te deixa sem palavras, depois te transforma em um contador de histórias.", a: "Ibn Battuta" },
            { q: "A vida é o que acontece entre uma viagem e outra.", a: "Autor Desconhecido" },
            { q: "O destino nunca é um lugar, mas uma nova forma de ver as coisas.", a: "Henry Miller" },
            { q: "Não me diga o quão educado você é, diga-me o quanto você viajou.", a: "Maomé" },
            { q: "Uma viagem de mil milhas começa com um único passo.", a: "Lao Tzu" },
            { q: "Não seguimos um mapa, mas sim um desejo.", a: "Autor Desconhecido" },
            { q: "Quem vive vê, mas quem viaja vê mais.", a: "Provérbio árabe" },
            { q: "Viajar é descobrir que todo mundo está errado sobre outros países.", a: "Aldous Huxley" },
            { q: "O perigo real não está em atravessar a montanha, mas em não a escalar.", a: "Friedrich Nietzsche" },
            { q: "Viajar é fatal para o preconceito, a intolerância e o pensamento limitado.", a: "Mark Twain" },
            { q: "Colecione momentos, não coisas.", a: "Autor Desconhecido" },
            { q: "O viajante vê o que vê. O turista vê o que veio ver.", a: "G. K. Chesterton" },
            { q: "Pegue apenas memórias, deixe apenas pegadas.", a: "Chefe Seattle" },
            { q: "Viver, é a coisa mais rara no mundo. A maioria das pessoas apenas existe.", a: "Oscar Wilde" },
            { q: "Viajar é a arte de mudar o cenário, mas não a mente.", a: "Autor Desconhecido" },
            { q: "Não há terras estranhas. É o viajante que é estranho.", a: "Robert Louis Stevenson" },
            { q: "A melhor parte de viajar é a aventura de planejar.", a: "Autor Desconhecido" },
            { q: "O maior presente que você pode dar a si mesmo é uma vida de aventura.", a: "Autor Desconhecido" },
            { q: "A aventura espera, vá e encontre-a.", a: "Autor Desconhecido" },
            { q: "É loucura odiar todas as rosas porque uma te espetou.", a: "Antoine de Saint-Exupéry" },
            { q: "A distância não é nada; é apenas o primeiro passo que é difícil.", a: "Marquise du Deffand" },
            { q: "Viajar não é apenas ver paisagens; é uma mudança que continua, profunda e permanente, na ideia de vida.", a: "Miriam Beard" },
            { q: "Lembre-se que felicidade é uma forma de viajar, não um destino.", a: "Autor Desconhecido" },
            { q: "Somos todos viajantes no grande deserto do mundo, e o melhor que podemos encontrar em nossas viagens é um amigo honesto.", a: "Robert Louis Stevenson" },
            { q: "A viagem é o viajante.", a: "Provérbio" },
            { q: "Não viaje apenas para escapar da vida, mas para que a vida não escape de você.", a: "Autor Desconhecido" },
            { q: "Viajar com a mente é fácil, mas viajar com o corpo é transformador.", a: "Autor Desconhecido" },
            { q: "A experiência de viajar é mais importante do que o dinheiro que se gasta.", a: "Autor Desconhecido" }
        ];

        if (btnCitacao) {
            btnCitacao.addEventListener("click", () => {
                const citacaoEl = document.getElementById("citacao");
                
                const randomIndex = Math.floor(Math.random() * localQuotes.length);
                const quote = localQuotes[randomIndex];

                if(citacaoEl) {
                    citacaoEl.textContent = `“${quote.q}” — ${quote.a}`;
                    citacaoEl.classList.remove('text-yellow-400'); 
                }
                
            });
            
            btnCitacao.click(); 
        }

        function salvarMemoria(fotoBase64) {
            const memoria = {
                titulo: document.getElementById("titulo").value.trim(),
                data: document.getElementById("data").value,
                foto: fotoBase64, 
                descricao: document.getElementById("descricao").value.trim(),
                avaliacao: document.querySelector('input[name="avaliacao"]:checked')?.value || "0",
                latitude: latInput.value,
                longitude: lonInput.value,
            };

            const memorias = JSON.parse(localStorage.getItem("memorias")) || [];
            memorias.push(memoria);
            localStorage.setItem("memorias", JSON.stringify(memorias));

            form.reset();
            latInput.value = "";
            lonInput.value = "";
            locText.textContent = "Nenhuma";

            window.location.href = "visualizar.html"; 
        }

        if (form) {
            form.addEventListener("submit", (e) => {
                e.preventDefault();

                const arquivo = fotoArquivoInput.files[0];
                if (arquivo) {
                    const reader = new FileReader();
                    reader.onload = function(event) {
                        salvarMemoria(event.target.result);
                    };
                    reader.onerror = function() {
                        alert("Erro ao ler o arquivo de imagem.");
                        salvarMemoria(null);
                    };
                    reader.readAsDataURL(arquivo); 
                } else {
                    salvarMemoria(null);
                }
            });
        }


        if (btnLocalizacao && mapModal && btnFecharMapa) {
            
            btnLocalizacao.addEventListener("click", () => {
                
                if (typeof L === 'undefined') {
                    locText.textContent = "Erro: Biblioteca do Mapa (Leaflet) não carregada.";
                    return;
                }
                
                initMapLeaflet(); 

                mapModal.classList.remove("hidden");
                
                const startLat = parseFloat(latInput.value) || defaultCoords.lat;
                const startLon = parseFloat(lonInput.value) || defaultCoords.lng;
                const startCoords = { lat: startLat, lng: startLon };
                
                setTimeout(() => {
                    map.setView([startCoords.lat, startCoords.lng], latInput.value ? 14 : 4); 
                    
                    if (latInput.value && lonInput.value) {
                        setMarkerAndSave(startCoords);
                    } else if (marker) {
                        marker.remove();
                        marker = null;
                    }
                }, 100);
            });

            btnFecharMapa.addEventListener("click", () => {
                mapModal.classList.add("hidden");
                if (map) {
                    map.remove();
                    map = null;
                    marker = null;
                }
            });

            mapModal.addEventListener("click", (e) => {
                if (e.target === mapModal) {
                    mapModal.classList.add("hidden");
                    if (map) {
                        map.remove();
                        map = null;
                        marker = null;
                    }
                }
            });
        } 
    }
});