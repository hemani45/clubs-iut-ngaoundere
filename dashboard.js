// ===== CONFIGURATION FIREBASE =====
const firebaseConfig = {
    apiKey: "AIzaSyBBQiBgNWXr8a4pJzww8YBMUoOsa3rOdT8",
    authDomain: "club-iut-ngaoundere.firebaseapp.com",
    projectId: "club-iut-ngaoundere",
    storageBucket: "club-iut-ngaoundere.firebasestorage.app",
    messagingSenderId: "359830378880",
    appId: "1:359830378880:web:700078da95392e8f31c965"
};

// Initialiser Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.firestore();

// Variables globales
let currentUser = null;

// ===== INITIALISATION =====
document.addEventListener('DOMContentLoaded', function() {
    const userData = localStorage.getItem('utilisateur');
    
    if (!userData) {
        window.location.href = 'connexion.html';
        return;
    }
    
    currentUser = JSON.parse(userData);
    console.log('Utilisateur connecté:', currentUser);
    
    initDashboard();
});

function initDashboard() {
    // Mettre à jour l'avatar et infos utilisateur
    updateUserAvatar(currentUser);
    
    // Initialiser la navigation sidebar
    initSidebarNavigation();
    
    // Gestion des boutons
    document.getElementById('header-deconnexion-btn').addEventListener('click', deconnexion);
    document.getElementById('sidebar-deconnexion-btn').addEventListener('click', deconnexion);
    
    document.getElementById('creer-club-btn').addEventListener('click', function() {
        window.location.href = 'creer_club.html';
    });
    
    // Charger les clubs au démarrage (section active)
    chargerClubs();
}

// ===== SIDEBAR NAVIGATION =====
function initSidebarNavigation() {
    const menuItems = document.querySelectorAll('.menu-item a');
    
    menuItems.forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Retirer active de tous
            menuItems.forEach(i => i.classList.remove('active'));
            
            // Ajouter active au cliqué
            this.classList.add('active');
            
            // Cacher toutes les sections
            const sections = document.querySelectorAll('.section-content');
            sections.forEach(section => {
                section.classList.remove('active');
            });
            
            // Afficher la section correspondante
            const section = this.getAttribute('data-section');
            const targetSection = document.getElementById(`${section}-list`);
            
            if (targetSection) {
                targetSection.classList.add('active');
                updateContentTitle(section);
                loadSectionData(section);
            }
        });
    });
}

function updateContentTitle(section) {
    const titles = {
        'clubs': 'Clubs disponibles',
        'evenements': 'Événements à venir',
        'publications': 'Dernières publications',
        'mes-clubs': 'Mes clubs'
    };
    
    const titleElement = document.getElementById('content-title');
    if (titleElement && titles[section]) {
        titleElement.textContent = titles[section];
    }
}

function loadSectionData(section) {
    console.log('Chargement section:', section);
    
    switch(section) {
        case 'clubs':
            chargerClubs();
            break;
        case 'evenements':
            chargerEvenements();
            break;
        case 'publications':
            chargerPublications();
            break;
        case 'mes-clubs':
            chargerMesClubs();
            break;
    }
}

function updateUserAvatar(user) {
    const avatar = document.getElementById('user-avatar');
    const name = document.getElementById('user-name');
    const email = document.getElementById('user-email');
    
    if (avatar && user.prenom && user.nom) {
        avatar.textContent = (user.prenom.charAt(0) + user.nom.charAt(0)).toUpperCase();
    }
    
    if (name) name.textContent = `${user.prenom} ${user.nom}`;
    if (email && user.email) email.textContent = user.email;
}

// ===== SECTION CLUBS =====
async function chargerClubs() {
    try {
        console.log('Chargement des clubs...');
        const container = document.getElementById('clubs-list');
        if (!container) {
            console.error('Conteneur clubs-list non trouvé');
            return;
        }
        
        container.innerHTML = '<div class="loading">Chargement des clubs...</div>';
        
        const snapshot = await db.collection('clubs').get();
        
        if (snapshot.empty) {
            container.innerHTML = createEmptyState('👥', 'Aucun club disponible', 'Soyez le premier à créer un club !');
            return;
        }
        
        // Vérifier dans quels clubs l'utilisateur est membre
        const mesClubsIds = await getMesClubsIds();
        
        // Créer un conteneur pour les cartes
        const cardsContainer = document.createElement('div');
        cardsContainer.className = 'cards-grid';
        
        snapshot.forEach(doc => {
            const club = doc.data();
            const isMembre = mesClubsIds.includes(doc.id);
            const clubElement = creerElementClub(club, doc.id, isMembre);
            cardsContainer.appendChild(clubElement);
        });
        
        // Remplacer le contenu
        container.innerHTML = '';
        container.appendChild(cardsContainer);
        
        // Ajouter les événements aux boutons
        setTimeout(() => {
            document.querySelectorAll('.rejoindre-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const clubId = this.getAttribute('data-club-id');
                    rejoindreClub(clubId);
                });
            });
            
            document.querySelectorAll('.quitter-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const clubId = this.getAttribute('data-club-id');
                    quitterClub(clubId);
                });
            });
            
            document.querySelectorAll('.voir-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const clubId = this.getAttribute('data-club-id');
                    voirClub(clubId);
                });
            });
        }, 100);
        
    } catch (error) {
        console.error("Erreur chargement clubs:", error);
        const container = document.getElementById('clubs-list');
        if (container) {
            container.innerHTML = `
                <div class="error">
                    ❌ Erreur de chargement : ${error.message}
                </div>
            `;
        }
    }
}

function creerElementClub(club, clubId, isMembre) {
    const div = document.createElement('div');
    div.className = 'card';
    div.id = `club-${clubId}`;
    
    const membresCount = club.nombre_membre || (club.membres ? club.membres.length : 0);
    const tags = (club.tags || []).join(', ') || 'Aucun tag';
    
    div.innerHTML = `
        <h4>${club.nom || 'Club sans nom'}</h4>
        <p>${club.description || 'Pas de description'}</p>
        <p><strong>👥 Membres:</strong> ${membresCount}</p>
        <p><strong>🏷️ Tags:</strong> ${tags}</p>
        <div class="card-actions">
            ${isMembre ? 
                `<button class="card-btn quitter-btn" data-club-id="${clubId}">
                    🚪 Quitter
                </button>
                <button class="card-btn voir-btn" data-club-id="${clubId}">
                    👁️ Voir
                </button>` : 
                `<button class="card-btn rejoindre-btn" data-club-id="${clubId}">
                    👍 Rejoindre
                </button>`
            }
        </div>
    `;
    
    return div;
}

// ===== SECTION ÉVÉNEMENTS =====
async function chargerEvenements() {
    try {
        console.log('Chargement des événements...');
        const container = document.getElementById('evenements-list');
        if (!container) return;
        
        container.innerHTML = '<div class="loading">Chargement des événements...</div>';
        
        const snapshot = await db.collection('evenements').get();
        
        if (snapshot.empty) {
            container.innerHTML = createEmptyState('📅', 'Aucun événement', 'Aucun événement programmé');
            return;
        }
        
        // Récupérer les clubs où l'utilisateur est membre
        const mesClubsIds = await getMesClubsIds();
        
        // Créer un conteneur pour les cartes
        const cardsContainer = document.createElement('div');
        cardsContainer.className = 'cards-grid';
        
        snapshot.forEach(doc => {
            const event = doc.data();
            const eventElement = creerElementEvenement(event, doc.id, mesClubsIds);
            cardsContainer.appendChild(eventElement);
        });
        
        // Remplacer le contenu
        container.innerHTML = '';
        container.appendChild(cardsContainer);
        
        // Ajouter les événements aux boutons
        setTimeout(() => {
            document.querySelectorAll('.participer-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const eventId = this.getAttribute('data-event-id');
                    participerEvenement(eventId);
                });
            });
        }, 100);
        
    } catch (error) {
        console.error("Erreur chargement événements:", error);
        const container = document.getElementById('evenements-list');
        if (container) {
            container.innerHTML = `
                <div class="error">
                    ❌ Erreur de chargement : ${error.message}
                </div>
            `;
        }
    }
}

function creerElementEvenement(event, eventId, mesClubsIds) {
    const div = document.createElement('div');
    div.className = 'card';
    
    // Gérer la structure evenement1 si existante
    let eventData = event;
    if (event.evenement1 && Array.isArray(event.evenement1)) {
        eventData = event.evenement1[0] || {};
    }
    
    // Vérifier si l'utilisateur peut participer
    const clubId = event.club_id;
    const peutParticiper = clubId ? mesClubsIds.includes(clubId) : true;
    
    // Formater date
    let dateStr = 'Date non définie';
    if (eventData.date) {
        try {
            const date = new Date(eventData.date);
            dateStr = date.toLocaleDateString('fr-FR', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (e) {
            dateStr = eventData.date;
        }
    }
    
    div.innerHTML = `
        <h4>${eventData.titre || 'Événement sans titre'}</h4>
        <p><strong>📅 Date:</strong> ${dateStr}</p>
        <p><strong>📍 Lieu:</strong> ${eventData.lieu || 'Non spécifié'}</p>
        <p><strong>🎯 Niveaux:</strong> ${getNiveauxStr(eventData)}</p>
        <p><strong>📚 Filières:</strong> ${getFilieresStr(eventData)}</p>
        <p>${eventData.description || ''}</p>
        <button class="card-btn participer-btn" 
                data-event-id="${eventId}"
                ${!peutParticiper ? 'disabled' : ''}>
            ${peutParticiper ? '✅ Participer' : '🔒 Rejoignez le club'}
        </button>
    `;
    
    return div;
}

// ===== SECTION PUBLICATIONS =====
async function chargerPublications() {
    try {
        console.log('Chargement des publications...');
        const container = document.getElementById('publications-list');
        if (!container) return;
        
        container.innerHTML = '<div class="loading">Chargement des publications...</div>';
        
        const snapshot = await db.collection('publications').get();
        
        if (snapshot.empty) {
            container.innerHTML = createEmptyState('📢', 'Aucune publication', 'Aucune publication disponible');
            return;
        }
        
        // Créer un conteneur pour les cartes
        const cardsContainer = document.createElement('div');
        cardsContainer.className = 'cards-grid';
        
        // Récupérer les infos des auteurs
        const publications = Array.from(snapshot.docs);
        const publicationsAvecAuteurs = await Promise.all(
            publications.map(async doc => {
                const pub = doc.data();
                const auteur = await getMembreInfo(pub.auteur_id);
                return {
                    id: doc.id,
                    ...pub,
                    auteur_nom: auteur ? `${auteur.prenom} ${auteur.nom}` : 'Auteur inconnu'
                };
            })
        );
        
        // Trier par date (plus récent d'abord)
        publicationsAvecAuteurs.sort((a, b) => {
            const dateA = a.date_publication ? new Date(a.date_publication) : new Date(0);
            const dateB = b.date_publication ? new Date(b.date_publication) : new Date(0);
            return dateB - dateA;
        });
        
        // Afficher
        publicationsAvecAuteurs.forEach(pub => {
            const pubElement = creerElementPublication(pub);
            cardsContainer.appendChild(pubElement);
        });
        
        // Remplacer le contenu
        container.innerHTML = '';
        container.appendChild(cardsContainer);
        
    } catch (error) {
        console.error("Erreur chargement publications:", error);
        const container = document.getElementById('publications-list');
        if (container) {
            container.innerHTML = `
                <div class="error">
                    ❌ Erreur de chargement : ${error.message}
                </div>
            `;
        }
    }
}

function creerElementPublication(pub) {
    const div = document.createElement('div');
    div.className = 'card';
    
    // Formater date
    let dateStr = 'Date inconnue';
    if (pub.date_publication) {
        try {
            const date = new Date(pub.date_publication);
            dateStr = date.toLocaleDateString('fr-FR', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (e) {
            console.warn("Erreur formatage date:", e);
        }
    }
    
    div.innerHTML = `
        <h4>${pub.titre || 'Publication sans titre'}</h4>
        <p class="pub-date">
            <small>📌 Publié le ${dateStr} par ${pub.auteur_nom || 'Auteur inconnu'}</small>
        </p>
        <p>${pub.contenus || 'Pas de contenu'}</p>
    `;
    
    return div;
}

// ===== SECTION MES CLUBS =====
async function chargerMesClubs() {
    try {
        console.log('Chargement de mes clubs...');
        const container = document.getElementById('mes-clubs-list');
        if (!container) return;
        
        container.innerHTML = '<div class="loading">Chargement de vos clubs...</div>';
        
        const snapshot = await db.collection('clubs').get();
        
        // Filtrer uniquement les clubs dont je suis président
        const mesClubsPresident = [];
        
        snapshot.forEach(doc => {
            const club = doc.data();
            const responsableId = club.responsable_id || club.resposable_id;
            
            if (responsableId === currentUser.id) {
                mesClubsPresident.push({ id: doc.id, ...club });
            }
        });
        
        if (mesClubsPresident.length === 0) {
            container.innerHTML = createEmptyState('🏆', 'Aucun club créé', 'Créez votre premier club pour le gérer ici !');
            return;
        }
        
        // Créer un conteneur pour les cartes
        const cardsContainer = document.createElement('div');
        cardsContainer.className = 'cards-grid';
        
        // Afficher les clubs présidentiels
        mesClubsPresident.forEach(club => {
            const clubElement = creerElementMesClub(club);
            cardsContainer.appendChild(clubElement);
        });
        
        // Remplacer le contenu
        container.innerHTML = '';
        container.appendChild(cardsContainer);
        
        // ===== ÉCOUTEURS POUR LES BOUTONS =====
        setTimeout(() => {
            // Bouton "Publier une annonce"
            document.querySelectorAll('.publier-btn').forEach(btn => {
                btn.addEventListener('click', async function() {
                    const clubId = this.getAttribute('data-club-id');
                    console.log('Publier cliqué pour club:', clubId);
                    
                    try {
                        // Récupérer le nom du club depuis Firestore
                        const clubDoc = await db.collection('clubs').doc(clubId).get();
                        if (clubDoc.exists) {
                            const clubData = clubDoc.data();
                            const clubNom = clubData.nom || 'Club sans nom';
                            
                            console.log('Ouverture modal publication pour:', clubNom);
                            ouvrirModalPublication(clubId, clubNom);
                        } else {
                            alert("❌ Club non trouvé");
                        }
                    } catch (error) {
                        console.error("Erreur récupération club:", error);
                        alert("❌ Erreur lors du chargement du club");
                    }
                });
            });
            
            // Bouton "Créer un événement"
            document.querySelectorAll('.creer-evenement-btn').forEach(btn => {
                btn.addEventListener('click', async function() {
                    const clubId = this.getAttribute('data-club-id');
                    console.log('Créer événement cliqué pour club:', clubId);
                    
                    try {
                        // Récupérer le nom du club depuis Firestore
                        const clubDoc = await db.collection('clubs').doc(clubId).get();
                        if (clubDoc.exists) {
                            const clubData = clubDoc.data();
                            const clubNom = clubData.nom || 'Club sans nom';
                            
                            console.log('Ouverture modal événement pour:', clubNom);
                            ouvrirModalEvenement(clubId, clubNom);
                        } else {
                            alert("❌ Club non trouvé");
                        }
                    } catch (error) {
                        console.error("Erreur récupération club:", error);
                        alert("❌ Erreur lors du chargement du club");
                    }
                });
            });
            
        }, 100);
        
    } catch (error) {
        console.error("Erreur chargement mes clubs:", error);
        const container = document.getElementById('mes-clubs-list');
        if (container) {
            container.innerHTML = `
                <div class="error">
                    ❌ Erreur de chargement : ${error.message}
                </div>
            `;
        }
    }
}

// ===== CRÉATION D'UNE CARTE CLUB POUR "MES CLUBS" =====
function creerElementMesClub(club) {
    const div = document.createElement('div');
    div.className = 'card';
    
    const membresCount = club.nombre_membre || (club.membres ? club.membres.length : 0);
    const tags = (club.tags || []).join(', ') || 'Aucun tag';
    
    div.innerHTML = `
        <h4>${club.nom || 'Club sans nom'}</h4>
        <p>${club.description || 'Pas de description'}</p>
        <div class="club-stats">
            <span class="stat-item">👥 ${membresCount} membres</span>
            <span class="stat-item">🏷️ ${tags}</span>
            <span class="stat-item">📅 ${club.date_creation || 'Date inconnue'}</span>
        </div>
        <div class="admin-actions">
            <button class="card-btn publier-btn" data-club-id="${club.id}">
                📝 Publier une annonce
            </button>
            <button class="card-btn creer-evenement-btn" data-club-id="${club.id}">
                📅 Créer un événement
            </button>
        </div>
    `;
    
    return div;
}

function creerElementMesClub(club) {
    const div = document.createElement('div');
    div.className = 'card';
    
    const membresCount = club.nombre_membre || (club.membres ? club.membres.length : 0);
    const tags = (club.tags || []).join(', ') || 'Aucun tag';
    
    div.innerHTML = `
        <h4>${club.nom || 'Club sans nom'}</h4>
        <p>${club.description || 'Pas de description'}</p>
        <div class="club-stats">
            <span class="stat-item">👥 ${membresCount} membres</span>
            <span class="stat-item">🏷️ ${tags}</span>
            <span class="stat-item">📅 ${club.date_creation || 'Date inconnue'}</span>
        </div>
        <div class="admin-actions">
            <button class="card-btn publier-btn" data-club-id="${club.id}">
                📝 Publier une annonce
            </button>
            <button class="card-btn creer-evenement-btn" data-club-id="${club.id}">
                📅 Créer un événement
            </button>
        </div>
    `;
    
    return div;
}

// ===== FONCTIONS UTILITAIRES =====
async function getMesClubsIds() {
    if (!currentUser || !currentUser.id) return [];
    
    try {
        const snapshot = await db.collection('clubs').get();
        const mesClubsIds = [];
        
        snapshot.forEach(doc => {
            const club = doc.data();
            const membres = club.membres || [];
            if (membres.includes(currentUser.id)) {
                mesClubsIds.push(doc.id);
            }
        });
        
        return mesClubsIds;
    } catch (error) {
        console.error("Erreur récupération clubs:", error);
        return [];
    }
}

async function getMembreInfo(membreId) {
    if (!membreId) return null;
    
    try {
        // Chercher dans la collection membres
        const membresSnapshot = await db.collection('membres').get();
        
        for (const doc of membresSnapshot.docs) {
            const membreData = doc.data();
            
            // Vérifier si c'est le bon document (par email ou id dans array)
            if (membreData.email && membreData.email.includes(membreId)) {
                return membreData;
            }
            
            // Vérifier dans l'array membres
            if (membreData.membres && Array.isArray(membreData.membres)) {
                for (const membre of membreData.membres) {
                    if (membre.id === membreId) {
                        return membre;
                    }
                }
            }
        }
        
        return null;
    } catch (error) {
        console.error("Erreur récupération membre:", error);
        return null;
    }
}

function getNiveauxStr(eventData) {
    const niveaux = eventData.niveau_concerner || eventData['niveau concerner'];
    if (niveaux && Array.isArray(niveaux)) {
        return niveaux.map(n => `Niveau ${n}`).join(', ');
    }
    return 'Tous niveaux';
}

function getFilieresStr(eventData) {
    const filieres = eventData.filiere_concerner || eventData['filiere_concerner'];
    if (filieres && Array.isArray(filieres)) {
        return filieres.join(', ');
    }
    return 'Toutes filières';
}

function createEmptyState(icon, title, message) {
    return `
        <div class="empty-state">
            <div class="empty-icon">${icon}</div>
            <h3>${title}</h3>
            <p>${message}</p>
        </div>
    `;
}

// ===== GESTION DES ACTIONS =====
async function rejoindreClub(clubId) {
    if (!currentUser || !currentUser.id) {
        alert("❌ Vous devez être connecté");
        return;
    }
    
    if (!confirm("Voulez-vous vraiment rejoindre ce club ?")) {
        return;
    }
    
    try {
        const clubRef = db.collection('clubs').doc(clubId);
        const clubDoc = await clubRef.get();
        
        if (!clubDoc.exists) {
            alert("❌ Club non trouvé");
            return;
        }
        
        const clubData = clubDoc.data();
        let membres = clubData.membres || [];
        
        if (membres.includes(currentUser.id)) {
            alert("ℹ️ Vous êtes déjà membre de ce club");
            return;
        }
        
        membres.push(currentUser.id);
        await clubRef.update({
            membres: membres,
            nombre_membre: membres.length
        });
        
        alert("✅ Vous avez rejoint le club avec succès !");
        
        // Recharger les sections
        chargerClubs();
        chargerEvenements();
        chargerPublications();
        chargerMesClubs();
        
    } catch (error) {
        console.error("Erreur adhésion:", error);
        alert("❌ Erreur lors de l'adhésion au club");
    }
}

async function quitterClub(clubId) {
    if (!currentUser || !currentUser.id) {
        alert("❌ Vous devez être connecté");
        return;
    }
    
    if (!confirm("Êtes-vous sûr de vouloir quitter ce club ?")) {
        return;
    }
    
    try {
        const clubRef = db.collection('clubs').doc(clubId);
        const clubDoc = await clubRef.get();
        
        if (!clubDoc.exists) {
            alert("❌ Club non trouvé");
            return;
        }
        
        const clubData = clubDoc.data();
        let membres = clubData.membres || [];
        
        // Ne pas permettre au président de quitter son propre club
        const responsableId = clubData.responsable_id || clubData.resposable_id;
        if (responsableId === currentUser.id) {
            alert("❌ Vous ne pouvez pas quitter votre propre club (vous êtes président)");
            return;
        }
        
        // Retirer l'utilisateur
        membres = membres.filter(id => id !== currentUser.id);
        
        await clubRef.update({
            membres: membres,
            nombre_membre: membres.length
        });
        
        alert("✅ Vous avez quitté le club");
        
        // Recharger les sections
        chargerClubs();
        chargerEvenements();
        chargerPublications();
        chargerMesClubs();
        
    } catch (error) {
        console.error("Erreur quitter club:", error);
        alert("❌ Erreur lors de la sortie du club");
    }
}

function participerEvenement(eventId) {
    alert(`✅ Vous participez à l'événement !\n(ID: ${eventId})`);
}

function voirClub(clubId) {
    alert(`Détails du club ${clubId} - Fonctionnalité à implémenter`);
}

// ===== FONCTIONS ADMIN (simplifiées pour l'instant) =====
function ouvrirFormulairePublication(clubId) {
    alert(`📝 Publication pour le club ${clubId} - Fonctionnalité à implémenter`);
}

function ouvrirFormulaireEvenement(clubId) {
    alert(`📅 Événement pour le club ${clubId} - Fonctionnalité à implémenter`);
}

function gererMembres(clubId) {
    alert(`👥 Gestion membres pour le club ${clubId} - Fonctionnalité à implémenter`);
}

function ouvrirParametresClub(clubId) {
    alert(`⚙️ Paramètres du club ${clubId} - Fonctionnalité à implémenter`);
}

function deconnexion() {
    localStorage.removeItem('utilisateur');
    sessionStorage.removeItem('utilisateur');
    window.location.href = 'index.html';
}
// ===== MODALS POUR PUBLICATIONS ET ÉVÉNEMENTS =====

// 1. Modal pour publier une annonce
function ouvrirModalPublication(clubId, clubNom) {
    const modalHTML = `
        <div class="modal-overlay" id="modal-publication">
            <div class="modal-container">
                <div class="modal-header">
                    <h3>📝 Publier une annonce</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <p class="modal-subtitle">Club: <strong>${clubNom}</strong></p>
                    
                    <form id="form-publication">
                        <div class="form-group">
                            <label for="publication-titre">Titre *</label>
                            <input type="text" id="publication-titre" required 
                                   placeholder="Titre de l'annonce" maxlength="100">
                        </div>
                        
                        <div class="form-group">
                            <label for="publication-contenu">Contenu *</label>
                            <textarea id="publication-contenu" required rows="5"
                                      placeholder="Contenu de l'annonce..."></textarea>
                        </div>
                        
                        <div class="form-group">
                            <label>Destinataires (optionnel)</label>
                            <div class="destinataires-options">
                                <label class="option-checkbox">
                                    <input type="checkbox" name="dest-filiere" value="glo">
                                    <span>📚 GLO</span>
                                </label>
                                <label class="option-checkbox">
                                    <input type="checkbox" name="dest-filiere" value="rsi">
                                    <span>💻 RSI</span>
                                </label>
                                <label class="option-checkbox">
                                    <input type="checkbox" name="dest-niveau" value="1">
                                    <span>🎓 Niveau 1</span>
                                </label>
                                <label class="option-checkbox">
                                    <input type="checkbox" name="dest-niveau" value="2">
                                    <span>🎓 Niveau 2</span>
                                </label>
                            </div>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary modal-close">Annuler</button>
                    <button class="btn btn-primary" id="btn-publier" data-club-id="${clubId}">
                        📢 Publier
                    </button>
                </div>
            </div>
        </div>
    `;
    
    afficherModal(modalHTML, clubId, 'publication');
}

// 2. Modal pour créer un événement
function ouvrirModalEvenement(clubId, clubNom) {
    const modalHTML = `
        <div class="modal-overlay" id="modal-evenement">
            <div class="modal-container">
                <div class="modal-header">
                    <h3>📅 Créer un événement</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <p class="modal-subtitle">Club: <strong>${clubNom}</strong></p>
                    
                    <form id="form-evenement">
                        <div class="form-group">
                            <label for="evenement-titre">Titre *</label>
                            <input type="text" id="evenement-titre" required 
                                   placeholder="Titre de l'événement" maxlength="100">
                        </div>
                        
                        <div class="form-group">
                            <label for="evenement-description">Description *</label>
                            <textarea id="evenement-description" required rows="4"
                                      placeholder="Description de l'événement..."></textarea>
                        </div>
                        
                        <div class="form-group">
                            <label for="evenement-date">Date et heure *</label>
                            <input type="datetime-local" id="evenement-date" required>
                        </div>
                        
                        <div class="form-group">
                            <label for="evenement-lieu">Lieu *</label>
                            <input type="text" id="evenement-lieu" required 
                                   placeholder="Amphi 500, Salle 101...">
                        </div>
                        
                        <div class="form-group">
                            <label>Filières concernées *</label>
                            <div class="destinataires-options">
                                <label class="option-checkbox">
                                    <input type="checkbox" name="event-filiere" value="glo" required>
                                    <span>📚 GLO</span>
                                </label>
                                <label class="option-checkbox">
                                    <input type="checkbox" name="event-filiere" value="rsi" required>
                                    <span>💻 RSI</span>
                                </label>
                                <label class="option-checkbox">
                                    <input type="checkbox" name="event-filiere" value="gim">
                                    <span>🏭 GIM</span>
                                </label>
                            </div>
                        </div>
                        
                        <div class="form-group">
                            <label>Niveaux concernés *</label>
                            <div class="destinataires-options">
                                <label class="option-checkbox">
                                    <input type="checkbox" name="event-niveau" value="1" required>
                                    <span>🎓 Niveau 1</span>
                                </label>
                                <label class="option-checkbox">
                                    <input type="checkbox" name="event-niveau" value="2" required>
                                    <span>🎓 Niveau 2</span>
                                </label>
                            </div>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary modal-close">Annuler</button>
                    <button class="btn btn-primary" id="btn-creer-evenement" data-club-id="${clubId}">
                        📅 Créer l'événement
                    </button>
                </div>
            </div>
        </div>
    `;
    
    afficherModal(modalHTML, clubId, 'evenement');
}

// 3. Fonction générique pour afficher les modals
function afficherModal(modalHTML, clubId, type) {
    // Supprimer tout modal existant
    const existingModal = document.querySelector('.modal-overlay');
    if (existingModal) existingModal.remove();
    
    // Ajouter le nouveau modal
    const modalContainer = document.createElement('div');
    modalContainer.innerHTML = modalHTML;
    document.body.appendChild(modalContainer.firstElementChild);
    
    // Ajouter le CSS si nécessaire
    ajouterCSSModal();
    
    // Écouteurs pour fermer
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', fermerModal);
    });
    
    // Fermer en cliquant à l'extérieur
    document.querySelector('.modal-overlay').addEventListener('click', function(e) {
        if (e.target.classList.contains('modal-overlay')) {
            fermerModal();
        }
    });
    
    // Gérer la soumission
    if (type === 'publication') {
        document.getElementById('btn-publier').addEventListener('click', function() {
            creerPublication(clubId, this);
        });
    } else if (type === 'evenement') {
        document.getElementById('btn-creer-evenement').addEventListener('click', function() {
            creerEvenement(clubId, this);
        });
    }
}

function fermerModal() {
    const modal = document.querySelector('.modal-overlay');
    if (modal) modal.remove();
}

// 4. Fonction pour créer une publication
async function creerPublication(clubId, button) {
    const titre = document.getElementById('publication-titre').value.trim();
    const contenu = document.getElementById('publication-contenu').value.trim();
    
    if (!titre || !contenu) {
        alert("❌ Le titre et le contenu sont obligatoires");
        return;
    }
    
    // Récupérer les destinataires
    const filieres = [];
    document.querySelectorAll('input[name="dest-filiere"]:checked').forEach(cb => {
        filieres.push(cb.value);
    });
    
    const niveaux = [];
    document.querySelectorAll('input[name="dest-niveau"]:checked').forEach(cb => {
        niveaux.push(cb.value);
    });
    
    button.disabled = true;
    button.textContent = "Publication en cours...";
    
    try {
        const nouvellePublication = {
            titre: titre,
            contenus: contenu,
            auteur_id: currentUser.id,
            club_id: clubId,
            date_publication: new Date().toISOString()
        };
        
        // Ajouter filières et niveaux si spécifiés
        if (filieres.length > 0) nouvellePublication.filieres_concernes = filieres;
        if (niveaux.length > 0) nouvellePublication.niveaux_concernes = niveaux;
        
        await db.collection('publications').add(nouvellePublication);
        
        alert("✅ Annonce publiée avec succès !");
        fermerModal();
        
        // Recharger les publications
        chargerPublications();
        
    } catch (error) {
        console.error("Erreur création publication:", error);
        alert("❌ Erreur lors de la publication");
    } finally {
        button.disabled = false;
        button.textContent = "📢 Publier";
    }
}

// 5. Fonction pour créer un événement
async function creerEvenement(clubId, button) {
    const titre = document.getElementById('evenement-titre').value.trim();
    const description = document.getElementById('evenement-description').value.trim();
    const date = document.getElementById('evenement-date').value;
    const lieu = document.getElementById('evenement-lieu').value.trim();
    
    // Vérifier filières
    const filieres = [];
    document.querySelectorAll('input[name="event-filiere"]:checked').forEach(cb => {
        filieres.push(cb.value);
    });
    
    // Vérifier niveaux
    const niveaux = [];
    document.querySelectorAll('input[name="event-niveau"]:checked').forEach(cb => {
        niveaux.push(cb.value);
    });
    
    if (!titre || !description || !date || !lieu || filieres.length === 0 || niveaux.length === 0) {
        alert("❌ Tous les champs sont obligatoires");
        return;
    }
    
    button.disabled = true;
    button.textContent = "Création en cours...";
    
    try {
        // Générer ID unique
        const eventsSnapshot = await db.collection('evenements').get();
        const nextId = `E${String(eventsSnapshot.size + 1).padStart(3, '0')}`;
        
        const nouvelEvenement = {
            evenement1: [{
                titre: titre,
                description: description,
                date: new Date(date).toISOString(),
                lieu: lieu,
                filiere_concerner: filieres,
                niveau_concerner: niveaux,
                id: nextId
            }],
            club_id: clubId,
            created_at: new Date().toISOString()
        };
        
        await db.collection('evenements').add(nouvelEvenement);
        
        alert(`✅ Événement "${titre}" créé avec succès !`);
        fermerModal();
        
        // Recharger les événements
        chargerEvenements();
        
    } catch (error) {
        console.error("Erreur création événement:", error);
        alert("❌ Erreur lors de la création de l'événement");
    } finally {
        button.disabled = false;
        button.textContent = "📅 Créer l'événement";
    }
}

// 6. CSS pour les modals
function ajouterCSSModal() {
    if (document.getElementById('modal-css')) return;
    
    const style = document.createElement('style');
    style.id = 'modal-css';
    style.textContent = `
        .modal-overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 2000;
            animation: fadeIn 0.3s ease;
        }
        
        .modal-container {
            background: white;
            border-radius: 12px;
            width: 90%;
            max-width: 600px;
            max-height: 90vh;
            overflow-y: auto;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
            animation: slideUp 0.3s ease;
        }
        
        .modal-header {
            background: linear-gradient(135deg, #d32f2f 0%, #b71c1c 100%);
            color: white;
            padding: 20px;
            border-radius: 12px 12px 0 0;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        
        .modal-header h3 {
            margin: 0;
            font-size: 1.4rem;
        }
        
        .modal-close {
            background: none;
            border: none;
            color: white;
            font-size: 1.8rem;
            cursor: pointer;
            line-height: 1;
        }
        
        .modal-body {
            padding: 25px;
        }
        
        .modal-subtitle {
            color: #666;
            margin-bottom: 20px;
            font-size: 1rem;
        }
        
        .modal-body .form-group {
            margin-bottom: 20px;
        }
        
        .modal-body label {
            display: block;
            margin-bottom: 8px;
            color: #444;
            font-weight: 600;
            font-size: 0.95rem;
        }
        
        .modal-body input,
        .modal-body textarea {
            width: 100%;
            padding: 12px 16px;
            border: 2px solid #e0e0e0;
            border-radius: 8px;
            font-size: 1rem;
            transition: all 0.3s ease;
            background: white;
            font-family: inherit;
        }
        
        .modal-body input:focus,
        .modal-body textarea:focus {
            border-color: #d32f2f;
            outline: none;
            box-shadow: 0 0 0 3px rgba(211, 47, 47, 0.1);
        }
        
        .modal-body textarea {
            min-height: 100px;
            resize: vertical;
        }
        
        .destinataires-options {
            display: flex;
            flex-wrap: wrap;
            gap: 15px;
            margin-top: 10px;
        }
        
        .option-checkbox {
            display: flex;
            align-items: center;
            gap: 8px;
            cursor: pointer;
        }
        
        .option-checkbox input {
            width: auto;
            margin: 0;
        }
        
        .option-checkbox span {
            font-size: 0.95rem;
            color: #555;
        }
        
        .modal-footer {
            padding: 20px;
            border-top: 1px solid #eee;
            display: flex;
            gap: 15px;
            justify-content: flex-end;
        }
        
        @keyframes slideUp {
            from { transform: translateY(50px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
        }
        
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }
    `;
    document.head.appendChild(style);
}