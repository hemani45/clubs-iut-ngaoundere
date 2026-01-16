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

// Connexion
document.getElementById('form-connexion').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const identifiant = document.getElementById('email').value.trim().toLowerCase();
    const password = document.getElementById('motdepasse').value;
    const messageDiv = document.getElementById('message');
    
    messageDiv.innerHTML = '';
    messageDiv.className = 'form-message';
    
    if (!identifiant || !password) {
        showMessage("Veuillez remplir tous les champs", "error");
        return;
    }
    
    try {
        // 1. Chercher par email du document
        let userFound = await chercherParEmailDocument(identifiant, password);
        
        // 2. Si pas trouvé, chercher par nom/prénom
        if (!userFound) {
            userFound = await chercherParNomPrenom(identifiant, password);
        }
        
        if (!userFound) {
            showMessage("Identifiant ou mot de passe incorrect", "error");
            return;
        }
        
        showMessage("Connexion réussie ! Redirection...", "success");
        
        // Stocker session
        const sessionData = {
            id: userFound.id || 'membre_' + Date.now(),
            nom: userFound.nom,
            prenom: userFound.prenom,
            email: userFound.email || identifiant,
            role: userFound.role || 'membre'
        };
        
        localStorage.setItem('utilisateur', JSON.stringify(sessionData));
        
        // Redirection
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1000);
        
    } catch (error) {
        console.error("Erreur:", error);
        showMessage("Erreur: " + error.message, "error");
    }
});

// Chercher par email du document
async function chercherParEmailDocument(email, password) {
    const membresRef = db.collection('membres');
    const snapshot = await membresRef.where('email', '==', email).get();
    
    if (snapshot.empty) return null;
    
    const doc = snapshot.docs[0];
    const data = doc.data();
    
    // Vérifier dans l'array membres
    if (data.membres && Array.isArray(data.membres)) {
        for (const membre of data.membres) {
            if (membre.mot_de_passe === password) {
                return {
                    ...membre,
                    email: data.email // Ajouter l'email du document
                };
            }
        }
    }
    
    return null;
}

// Chercher par nom/prénom
async function chercherParNomPrenom(identifiant, password) {
    const membresRef = db.collection('membres');
    const snapshot = await membresRef.get();
    
    for (const doc of snapshot.docs) {
        const data = doc.data();
        
        if (data.membres && Array.isArray(data.membres)) {
            for (const membre of data.membres) {
                // Vérifier nom.prénom ou prénom.nom
                const nomComplet1 = (membre.prenom + "." + membre.nom).toLowerCase();
                const nomComplet2 = (membre.nom + "." + membre.prenom).toLowerCase();
                
                if ((nomComplet1 === identifiant || nomComplet2 === identifiant || 
                     membre.prenom.toLowerCase() === identifiant) && 
                    membre.mot_de_passe === password) {
                    return {
                        ...membre,
                        email: data.email || identifiant
                    };
                }
            }
        }
    }
    
    return null;
}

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

// Au chargement
document.addEventListener('DOMContentLoaded', function() {
    const userData = localStorage.getItem('utilisateur');
    if (userData) {
        const user = JSON.parse(userData);
        document.getElementById('email').value = user.email || '';
    }
});