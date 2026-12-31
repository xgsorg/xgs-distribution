# XGS DISTRIBUTION
Plateforme distribution tout-en-un : musique/vidéo, produits digitaux, produits physiques. FR/EN.
Catalogue exemples étiquetés, panier, commande + soumission vendeur/artiste par courriel (aucun dossier stocké, métadonnées paiement admin seulement), Stripe Checkout + Interac ligne15000@outlook.com, admin /admin-stats.html (visites, paiements, IP 24h auto-purgées).
## Env Railway
STRIPE_SECRET_KEY (partagée), STRIPE_BUSINESS_NAME=XGS DISTRIBUTION, EMAILJS_PUBLIC_KEY/SERVICE_ID/TEMPLATE_ID (+PRIVATE_KEY), ADMIN_PASSWORD, OWNER_EMAIL=ligne15000@outlook.com, DATABASE_URL optionnel (persistance admin).
## Deploy
Repo GitHub xgsorg/xgs-distribution → Railway service xgs-distribution (projet lucky-creation), domaine xgs-distribution-production.up.railway.app. Start: node server.js.
Note: cartes Stripe suspendues au compte depuis 2026-12-24 (non revérifié) — session Checkout ≠ cartes acceptées. Interac reste fonctionnel.
