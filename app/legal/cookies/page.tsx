import ContentPage from "@/components/content-page";
export const metadata={title:"Politique de cookies | Edit Market Pro"};
export default function CookiesPage(){return <ContentPage legalReview eyebrow="COOKIES" title="Cookies et stockage local" description="Informations sur les cookies et éléments stockés dans votre navigateur." sections={[
{title:"Technologies essentielles",body:"Des cookies ou mécanismes similaires maintiennent votre session Supabase, sécurisent l’accès au compte et permettent les fonctions protégées. Sans eux, certaines fonctions ne peuvent pas fonctionner."},
{title:"Préférences",body:"La devise et certaines préférences d’affichage peuvent être conservées dans le stockage local du navigateur."},
{title:"Mesure d’audience",body:"Aucun outil publicitaire ou analytique non essentiel ne doit être activé sans le consentement requis par la loi applicable. La liste réelle des cookies et leurs durées devra être mise à jour après activation d’outils d’analyse."},
{title:"Gestion",body:"Vous pouvez supprimer les cookies et données du site depuis les paramètres de votre navigateur. Cela peut vous déconnecter et réinitialiser vos préférences."}
]}/>;}
