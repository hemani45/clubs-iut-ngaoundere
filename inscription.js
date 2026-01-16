// Configuration Firebase
const firebaseConfig = {
    apiKey: "AIzaSyBBQiBgNWXr8a4pJzww8YBMUoOsa3rOdT8",
    authDomain: "club-iut-ngaoundere.firebaseapp.com",
    projectId: "club-iut-ngaoundere",
    storageBucket: "club-iut-ngaoundere.firebasestorage.app",
    messagingSenderId: "359830378880",
    appId: "1:359830378880:web:700078da95392e8f31c965"
};

// Initialiser Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// Gestion de l'inscription
document.getElementById('form-inscription').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    // Récupérer les valeurs
    const nom = document.getElementById('nom').value.trim();
    const prenom = document.getElementById('prenom').value.trim();
    const email = document.getElementById('email').value.trim();
    const motdepasse = document.getElementById('motdepasse').value;
    const confirmation = document.getElementById('confirmation').value;
    const messageDiv = document.getElementById('message');
    
    // Réinitialiser le message
    messageDiv.innerHTML = '';
    messageDiv.className = 'form-message';
    
    // Validation
    if (!nom || !prenom || !email || !motdepasse || !confirmation) {
        showMessage("Tous les champs sont obligatoires", "error");
        return;
    }
    
    if (motdepasse !== confirmation) {
        showMessage("Les mots de passe ne correspondent pas", "error");
        return;
    }
    
    if (motdepasse.length < 6) {
        showMessage("Le mot de passe doit contenir au moins 6 caractères", "error");
        return;
    }
    
    try {
        // Vérifier si l'email existe déjà
        const membresRef = db.collection('membres');
        const snapshot = await membresRef.where('email', '==', email).get();
        
        if (!snapshot.empty) {
            showMessage("Cet email est déjà utilisé", "error");
            return;
        }
        
        // Générer un ID unique
        const membreId = 'membre_' + Date.now();
        
        // Créer le document avec la structure CORRECTE
        const nouveauMembre = {
            email: email,  // Email au niveau racine
            membres: [     // Array avec le membre
                {
                    id: membreId,
                    nom: nom,
                    prenom: prenom,
                    mot_de_passe: motdepasse,
                    role: "membre",
                    date_inscription: new Date().toISOString()
                }
            ]
        };
        
        // Ajouter à Firebase
        await membresRef.add(nouveauMembre);
        
        showMessage("Inscription réussie ! Redirection...", "success");
        
        // Stocker les infos dans localStorage
        localStorage.setItem('utilisateur', JSON.stringify({
            id: membreId,
            nom: nom,
            prenom: prenom,
            email: email,
            role: "membre"
        }));
        
        // Redirection vers le dashboard après 2 secondes
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 2000);
        
    } catch (error) {
        console.error("Erreur lors de l'inscription:", error);
        showMessage("Erreur: " + error.message, "error");
    }
});

function showMessage(text, type) {
    const messageDiv = document.getElementById('message');
    messageDiv.textContent = text;
    messageDiv.className = `form-message ${type}`;
    
    if (type === 'success') {
        messageDiv.style.color = '#2e7d32';
        messageDiv.style.backgroundColor = '#e8f5e9';
        messageDiv.style.borderColor = '#c8e6c9';
    } else {
        messageDiv.style.color = '#c62828';
        messageDiv.style.backgroundColor = '#ffebee';
        messageDiv.style.borderColor = '#ffcdd2';
    }
}