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
    console.log('Page création de club - Chargement...');
    
    // Vérifier la connexion
    const userData = localStorage.getItem('utilisateur');
    
    if (!userData) {
        window.location.href = 'connexion.html';
        return;
    }
    
    currentUser = JSON.parse(userData);
    console.log('Utilisateur connecté:', currentUser);
    
    // Initialiser l'interface
    initInterface();
    
    // FORCER l'affichage de l'étape 1 seulement
    setTimeout(() => {
        document.getElementById('step-1').classList.add('active');
        document.getElementById('step-2').classList.remove('active');
        document.getElementById('step-3').classList.remove('active');
    }, 100);
});

function initInterface() {
    console.log('Initialisation interface...');
    
    // Désactiver les boutons au début
    const btnEtape1 = document.getElementById('btn-etape1');
    const btnCreer = document.getElementById('btn-creer');
    
    if (btnEtape1) btnEtape1.disabled = true;
    if (btnCreer) btnCreer.disabled = true;
    
    // FORCER : Masquer étapes 2 et 3, montrer étape 1
    document.getElementById('step-2').style.display = 'none';
    document.getElementById('step-3').style.display = 'none';
    document.getElementById('step-1').style.display = 'block';
    
    // Limiter les tags à 3 maximum
    const tagCheckboxes = document.querySelectorAll('input[name="tag"]');
    tagCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            const checkedTags = document.querySelectorAll('input[name="tag"]:checked');
            if (checkedTags.length > 3) {
                this.checked = false;
                showMessage("Maximum 3 tags autorisés", "error");
            }
            validerTags();
        });
    });
    
    // Gestion de la déconnexion
    const deconnexionBtn = document.getElementById('deconnexion-btn');
    if (deconnexionBtn) {
        deconnexionBtn.addEventListener('click', function() {
            localStorage.removeItem('utilisateur');
            window.location.href = 'index.html';
        });
    }
    
    // TEST : Ajouter un écouteur pour déboguer
    const btnTest = document.getElementById('btn-etape1');
    if (btnTest) {
        btnTest.addEventListener('click', function() {
            console.log('Bouton Suivant cliqué !');
        });
    }
}

// ===== NAVIGATION ENTRE ÉTAPES =====
function passerEtape2() {
    console.log('passerEtape2 appelé');
    
    if (validerEtape1()) {
        console.log('Validation étape 1 OK, passage à étape 2');
        
        // Cacher étape 1
        document.getElementById('step-1').classList.remove('active');
        document.getElementById('step-1').style.display = 'none';
        
        // Afficher étape 2
        document.getElementById('step-2').classList.add('active');
        document.getElementById('step-2').style.display = 'block';
        
        // Mettre à jour la barre de progression
        document.querySelector('.progress-step[data-step="1"]').classList.remove('active');
        document.querySelector('.progress-step[data-step="2"]').classList.add('active');
        
        console.log('Étape 2 affichée avec succès');
    } else {
        console.log('Validation étape 1 échouée');
        showMessage("Veuillez corriger les erreurs avant de continuer", "error");
    }
}

function retourEtape1() {
    console.log('retourEtape1 appelé');
    
    // Cacher étape 2
    document.getElementById('step-2').classList.remove('active');
    document.getElementById('step-2').style.display = 'none';
    
    // Afficher étape 1
    document.getElementById('step-1').classList.add('active');
    document.getElementById('step-1').style.display = 'block';
    
    // Mettre à jour la barre de progression
    document.querySelector('.progress-step[data-step="2"]').classList.remove('active');
    document.querySelector('.progress-step[data-step="1"]').classList.add('active');
    
    console.log('Retour à l\'étape 1 réussi');
}

function afficherConfirmation(nomClub) {
    console.log('afficherConfirmation appelé pour:', nomClub);
    
    // Cacher étape 2
    document.getElementById('step-2').classList.remove('active');
    document.getElementById('step-2').style.display = 'none';
    
    // Afficher étape 3
    document.getElementById('step-3').classList.add('active');
    document.getElementById('step-3').style.display = 'block';
    
    // Mettre à jour la barre de progression
    document.querySelector('.progress-step[data-step="2"]').classList.remove('active');
    document.querySelector('.progress-step[data-step="3"]').classList.add('active');
    
    // Afficher le résumé du club
    document.getElementById('club-summary').innerHTML = `
        <p><strong>Nom :</strong> ${nomClub}</p>
        <p><strong>Date de création :</strong> ${new Date().toLocaleDateString('fr-FR')}</p>
        <p><strong>Statut :</strong> Actif</p>
        <p><strong>Votre rôle :</strong> Président</p>
    `;
    
    console.log('Étape 3 affichée avec succès');
}

function redirigerDashboard() {
    console.log('Redirection vers dashboard');
    window.location.href = 'dashboard.html';
}

// ===== VALIDATION =====
function validerEtape1() {
    const nom = document.getElementById('nom-club').value.trim();
    const description = document.getElementById('description-club').value.trim();
    let isValid = true;
    
    console.log('Validation étape 1 - Nom:', nom, 'Description:', description.length, 'caractères');
    
    // Réinitialiser les erreurs
    document.getElementById('error-nom').textContent = '';
    document.getElementById('error-description').textContent = '';
    
    // Validation du nom
    if (!nom) {
        document.getElementById('error-nom').textContent = 'Le nom du club est obligatoire';
        isValid = false;
        console.log('Erreur: Nom vide');
    } else if (nom.length < 3) {
        document.getElementById('error-nom').textContent = 'Le nom doit avoir au moins 3 caractères';
        isValid = false;
        console.log('Erreur: Nom trop court');
    } else if (nom.length > 50) {
        document.getElementById('error-nom').textContent = 'Le nom ne doit pas dépasser 50 caractères';
        isValid = false;
        console.log('Erreur: Nom trop long');
    }
    
    // Validation de la description
    if (!description) {
        document.getElementById('error-description').textContent = 'La description est obligatoire';
        isValid = false;
        console.log('Erreur: Description vide');
    } else if (description.length < 10) {
        document.getElementById('error-description').textContent = 'La description doit avoir au moins 10 caractères';
        isValid = false;
        console.log('Erreur: Description trop courte');
    } else if (description.length > 500) {
        document.getElementById('error-description').textContent = 'La description ne doit pas dépasser 500 caractères';
        isValid = false;
        console.log('Erreur: Description trop longue');
    }
    
    // Validation des tags
    if (!validerTags()) {
        isValid = false;
        console.log('Erreur: Tags invalides');
    }
    
    // Activer/désactiver le bouton suivant
    const btnEtape1 = document.getElementById('btn-etape1');
    if (btnEtape1) {
        btnEtape1.disabled = !isValid;
        console.log('Bouton Suivant désactivé?:', !isValid);
    }
    
    console.log('Validation étape 1 résultat:', isValid);
    return isValid;
}

function validerTags() {
    const tags = document.querySelectorAll('input[name="tag"]:checked');
    const errorTags = document.getElementById('error-tags');
    
    console.log('Tags sélectionnés:', tags.length);
    
    if (tags.length === 0) {
        errorTags.textContent = 'Sélectionnez au moins 1 tag';
        console.log('Erreur: Aucun tag sélectionné');
        return false;
    } else if (tags.length > 3) {
        errorTags.textContent = 'Maximum 3 tags autorisés';
        console.log('Erreur: Trop de tags');
        return false;
    } else {
        errorTags.textContent = '';
        console.log('Tags valides');
        return true;
    }
}

function validerCode() {
    const code = document.getElementById('code-secret').value.trim();
    const confirmation = document.getElementById('confirmation-code').value.trim();
    let isValid = true;
    
    console.log('Validation code - Code:', code, 'Confirmation:', confirmation);
    
    // Réinitialiser les erreurs
    document.getElementById('error-code').textContent = '';
    document.getElementById('error-confirmation').textContent = '';
    
    if (!code) {
        document.getElementById('error-code').textContent = 'Le code est requis';
        isValid = false;
        console.log('Erreur: Code vide');
    } else if (code.length < 5) {
        document.getElementById('error-code').textContent = 'Le code doit avoir au moins 5 caractères';
        isValid = false;
        console.log('Erreur: Code trop court');
    }
    
    if (!confirmation) {
        document.getElementById('error-confirmation').textContent = 'La confirmation est requise';
        isValid = false;
        console.log('Erreur: Confirmation vide');
    } else if (code !== confirmation) {
        document.getElementById('error-confirmation').textContent = 'Les codes ne correspondent pas';
        isValid = false;
        console.log('Erreur: Codes différents');
    }
    
    // Activer/désactiver le bouton créer
    const btnCreer = document.getElementById('btn-creer');
    if (btnCreer) {
        btnCreer.disabled = !isValid;
        console.log('Bouton Créer désactivé?:', !isValid);
    }
    
    console.log('Validation code résultat:', isValid);
    return isValid;
}

function validerEtCreer() {
    console.log('validerEtCreer appelé');
    
    if (validerCode() && validerEtape1()) {
        console.log('Validation complète OK, lancement création club');
        // Lancer la création du club
        creerClub();
    } else {
        console.log('Validation échouée, création annulée');
        showMessage("Veuillez corriger toutes les erreurs avant de créer le club", "error");
    }
}

// ===== CRÉATION DU CLUB =====
async function creerClub() {
    console.log('Début création club...');
    
    // Récupérer les données
    const nom = document.getElementById('nom-club').value.trim();
    const description = document.getElementById('description-club').value.trim();
    const codeSaisi = document.getElementById('code-secret').value.trim();
    const confirmation = document.getElementById('confirmation-code').value.trim();
    
    console.log('Données récupérées:', { nom, description, codeSaisi });
    
    // Validation finale
    if (!validerEtape1()) {
        showMessage("Veuillez corriger les erreurs dans l'étape 1", "error");
        retourEtape1();
        return;
    }
    
    if (!validerCode()) {
        showMessage("Veuillez corriger les erreurs dans le code", "error");
        return;
    }
    
    if (codeSaisi !== confirmation) {
        showMessage("Les codes ne correspondent pas", "error");
        return;
    }
    
    // Récupérer les tags sélectionnés
    const tags = [];
    document.querySelectorAll('input[name="tag"]:checked').forEach(checkbox => {
        tags.push(checkbox.value);
    });
    console.log('Tags récupérés:', tags);
    
    // Désactiver le bouton pendant le traitement
    const btnCreer = document.getElementById('btn-creer');
    const texteOriginal = btnCreer.innerHTML;
    btnCreer.disabled = true;
    btnCreer.innerHTML = '🔄 Création en cours...';
    
    try {
        showMessage("Vérification du code...", "info");
        console.log('Vérification du code en cours...');
        
        // 1. Vérifier si le code existe et n'est pas utilisé
        const codesRef = db.collection('codes_secrets');
        const querySnapshot = await codesRef
            .where('code', '==', codeSaisi.toLowerCase())
            .where('utilise', '==', false)
            .get();
        
        console.log('Résultat vérification code:', querySnapshot.size, 'documents trouvés');
        
        if (querySnapshot.empty) {
            showMessage("❌ Code invalide ou déjà utilisé", "error");
            console.log('Code invalide ou déjà utilisé');
            btnCreer.disabled = false;
            btnCreer.innerHTML = texteOriginal;
            return;
        }
        
        // Récupérer le document du code
        const codeDoc = querySnapshot.docs[0];
        const codeData = codeDoc.data();
        console.log('Code trouvé:', codeData);
        
        // 2. Vérifier si un club avec ce nom existe déjà
        const clubsRef = db.collection('clubs');
        const nomClubSnapshot = await clubsRef
            .where('nom', '==', nom)
            .get();
        
        console.log('Vérification nom club:', nomClubSnapshot.size, 'clubs avec ce nom');
        
        if (!nomClubSnapshot.empty) {
            showMessage("❌ Un club avec ce nom existe déjà", "error");
            console.log('Nom de club déjà utilisé');
            btnCreer.disabled = false;
            btnCreer.innerHTML = texteOriginal;
            return;
        }
        
        showMessage("Création du club en cours...", "info");
        console.log('Création du club...');
        
        // 3. Créer le club avec la structure exacte
        const dateCreation = new Date().toISOString().split('T')[0];
        
        const nouveauClub = {
            nom: nom,
            description: description,
            code_secret_président: codeSaisi,
            date_creation: dateCreation,
            membres: [currentUser.id],
            nombre_membre: 1,
            responsable_id: currentUser.id,
            tags: tags.slice(0, 3)
        };
        
        console.log('Nouveau club à créer:', nouveauClub);
        
        // Ajouter le club à Firestore
        const clubDocRef = await clubsRef.add(nouveauClub);
        const clubId = clubDocRef.id;
        console.log('Club créé avec ID:', clubId);
        
        // 4. Marquer le code comme utilisé
        await codesRef.doc(codeDoc.id).update({
            utilise: true,
            date_utilisation: new Date().toISOString(),
            utilise_par: currentUser.id,
            club_creer: nom,
            club_id: clubId
        });
        console.log('Code marqué comme utilisé');
        
        // 5. Mettre à jour le rôle de l'utilisateur dans localStorage
        const updatedUser = { 
            ...currentUser, 
            role: 'président',
            club_president: nom,
            club_president_id: clubId
        };
        localStorage.setItem('utilisateur', JSON.stringify(updatedUser));
        console.log('Utilisateur mis à jour dans localStorage');
        
        // 6. Afficher l'étape de confirmation
        afficherConfirmation(nom);
        
        // 7. Afficher le message de succès
        showMessage(`✅ Club "${nom}" créé avec succès !`, "success");
        console.log('Club créé avec succès!');
        
    } catch (error) {
        console.error("Erreur lors de la création du club:", error);
        showMessage("❌ Erreur: " + error.message, "error");
        
        // Réactiver le bouton en cas d'erreur
        btnCreer.disabled = false;
        btnCreer.innerHTML = texteOriginal;
    }
}

// ===== FONCTIONS UTILITAIRES =====
function showMessage(text, type) {
    const messageDiv = document.getElementById('message');
    if (!messageDiv) {
        console.error('Message div non trouvé!');
        return;
    }
    
    messageDiv.textContent = text;
    messageDiv.className = `form-message ${type}`;
    
    console.log('Message affiché:', type, '-', text);
    
    // Styles selon le type
    const styles = {
        'success': {
            color: '#2e7d32',
            backgroundColor: '#e8f5e9',
            borderColor: '#c8e6c9'
        },
        'error': {
            color: '#c62828',
            backgroundColor: '#ffebee',
            borderColor: '#ffcdd2'
        },
        'info': {
            color: '#1565c0',
            backgroundColor: '#e3f2fd',
            borderColor: '#bbdefb'
        }
    };
    
    if (styles[type]) {
        messageDiv.style.color = styles[type].color;
        messageDiv.style.backgroundColor = styles[type].backgroundColor;
        messageDiv.style.borderColor = styles[type].borderColor;
        messageDiv.style.borderLeft = `4px solid ${styles[type].borderColor}`;
        messageDiv.style.padding = '15px';
        messageDiv.style.borderRadius = '8px';
        messageDiv.style.margin = '15px 0';
    }
    
    // Masquer les messages d'erreur après 5 secondes
    if (type === 'error') {
        setTimeout(() => {
            if (messageDiv.textContent === text) {
                messageDiv.textContent = '';
                messageDiv.className = 'form-message';
            }
        }, 5000);
    }
}