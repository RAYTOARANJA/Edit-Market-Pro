# Emails Brevo — authentification et confirmations de commande

## 1. Emails de connexion Supabase Auth (SMTP)

Les emails de confirmation d'inscription, de changement de mot de passe et de récupération sont envoyés par Supabase Auth. Ils utilisent le SMTP personnalisé configuré dans Supabase, pas la clé API Brevo de l'application.

1. Dans Brevo, ouvre **Paramètres → Expéditeurs, domaines et IP dédiées** et authentifie un domaine d'envoi que tu contrôles. Ajoute les enregistrements DNS SPF/DKIM indiqués par Brevo et attends la validation.
2. Crée un expéditeur sur ce domaine. Ne choisis pas une adresse d'un domaine que tu n'as pas le droit de configurer.
3. Dans Brevo, ouvre **Paramètres → SMTP & API → SMTP**. Copie l'identifiant SMTP affiché et génère une clé SMTP. La clé SMTP n'est pas la clé API.
4. Dans Supabase, ouvre **Authentication → Emails → SMTP Settings**, active **Enable Custom SMTP** et renseigne :
   - Host : `smtp-relay.brevo.com`
   - Port : `587` (STARTTLS)
   - Username : l'identifiant SMTP indiqué par Brevo
   - Password : la clé SMTP générée dans Brevo
   - Sender email : ton expéditeur vérifié
   - Sender name : `Edit Market Pro`
5. Enregistre, puis teste une inscription avec une adresse externe à l'équipe Supabase et vérifie la réception ainsi que les journaux transactionnels Brevo.

N'envoie jamais la clé SMTP ou la clé API dans GitHub, dans le navigateur ou dans un message public. Brevo indique qu'il faut utiliser une clé SMTP pour le relais SMTP, pas une clé API.

## 2. Email de confirmation de commande (API Brevo)

Le code du site envoie un message après que le webhook a confirmé le paiement. Il utilise l'API HTTP de Brevo, donc une **clé API Brevo** distincte de la clé SMTP.

Dans les variables d'environnement **Vercel** (Preview et Production selon l'environnement à tester), ajoute :
- `BREVO_API_KEY` : clé API Brevo, uniquement côté serveur
- `BREVO_SENDER_EMAIL` : adresse d'expéditeur vérifiée dans Brevo
- `BREVO_SENDER_NAME` : `Edit Market Pro`
- `NEXT_PUBLIC_SITE_URL` : URL publique du site

Dans **Supabase → Edge Functions → Secrets**, ajoute aussi `ADMIN_EMAIL` avec l'adresse administrateur utilisée par le projet. Cette variable est lue par la fonction Edge d'envoi des campagnes. Redéploie ensuite `send-email-campaign` pour prendre en compte son nouveau code.

Après avoir configuré ces valeurs, redéploie le site Vercel. Effectue un achat Stripe en mode test uniquement et vérifie le journal d'envoi Brevo.

## 3. Migration de base de données

Avant de tester les confirmations, applique dans Supabase SQL Editor le fichier `supabase/migrations/20261205190000_order_confirmation_email.sql`. Il ajoute le champ qui empêche l'envoi répété du même email lors des nouvelles tentatives du webhook.

Le lien du reçu dans l'email nécessite une session client : le client doit être connecté au même compte que celui qui a passé la commande pour télécharger son reçu.
