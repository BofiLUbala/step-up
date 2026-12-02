# Modèles d'e-mail · stages académiques et cotations

Variables entre `{{ }}`. Expéditeur : `notifications@stepup.example` (relais STEP-Up), `Reply-To` : l'adresse de la personne à l'origine de l'action.
Le prototype envoie ces messages dans la messagerie STEP-Up (`sysMessage` dans `js/store.js`).

---

## 1. Code d'autorisation (vaut lettre officielle de stage académique) → étudiant

**Objet :** Votre code d’autorisation de stage académique · {{university.sigle}}
**Pièce jointe :** `Lettre-stage-{{code}}.pdf`

```
{{university.name}} ({{university.sigle}})
Coordination des stages · Réf. {{letter_ref}}

LETTRE D’AUTORISATION DE STAGE ACADÉMIQUE

Nous certifions que {{student.first_name}} {{student.last_name}}, étudiant(e) régulièrement inscrit(e)
en {{promotion}} ({{faculty}}), est autorisé(e) à effectuer un stage académique d’une durée de {{duration}},
du {{start_date}} au {{end_date}}, dans le cadre de la validation de son cursus.
Encadreur académique : {{academic_supervisor}}.

CODE D’AUTORISATION : {{code}}

Ce code vaut lettre officielle de stage académique. Il peut être présenté à deux (2) structures d’accueil
au maximum et devient définitivement inutilisable dès qu’une structure valide l’admission.
Il est vérifiable sur la plateforme STEP-Up.

Fait à {{university.city}}, le {{issued_at}}
Pour la Coordination de l’établissement : {{issuer}}
```

## 2. Candidature avec code (utilisation n/2) → étudiant et entreprise

**Étudiant — Objet :** Candidature envoyée · {{offer.title}}
> Votre code {{code}} a été accepté : votre candidature est transmise directement à {{company.name}}.
> Utilisations du code : {{current_uses}} sur 2.

**Entreprise — Objet :** Candidature de stage académique · {{offer.title}}
> {{student.name}} postule à « {{offer.title}} » avec le code d’autorisation {{code}} délivré par {{university.name}}.
> Ce code vaut lettre officielle de stage académique. À traiter dans votre espace > Candidatures reçues.

## 3. « Retenu par l’entreprise » → convocation (étudiant), confirmation (entreprise), information (Coordination)

**Objet :** Convocation · {{offer.title}}
```
Bonne nouvelle : {{company.name}} a retenu votre candidature pour le poste « {{offer.title}} ».
Vous êtes convoqué(e) :

📅 {{date_long}}, {{start}} – {{end}}
📍 {{address}} · {{room_floor}}            (ou 💻 Visioconférence : {{video_link}})
👤 Contact sur place : {{contact_name}} ({{contact_phone}})

Note de convocation :
{{convocation_note}}

Le rendez-vous figure dans votre agenda STEP-Up (fichier .ics joint).
```

## 4. Code verrouillé après admission → étudiant, établissement, autres entreprises

- **Étudiant :** « Admission en stage académique confirmée » : votre code {{code}} est désormais verrouillé et vos autres candidatures de stage académique sont clôturées.
- **Établissement :** « Admission en stage académique · {{student.name}} » : {{company.name}} a validé l’admission ; code {{code}} verrouillé.
- **Autre entreprise :** « Candidature clôturée · {{offer.title}} » : l’étudiant(e) a été admis(e) en stage académique dans une autre structure.

## 5. Lot de cotations → établissement

**Objet :** Lot de cotations reçu · {{batch.ref}}
```
{{company.name}} vous transmet {{batch.count}} cotation(s) de stage :
{{#each items}}· {{student.name}} : {{total}}/20 ({{mention}})
{{/each}}
À valider dans votre espace > Cotations reçues.
```

## 6. Validation académique → étudiant

**Objet :** Cotation de stage validée
> Votre cotation de stage chez {{company.name}} a été validée par votre établissement : {{total}}/20 ({{mention}}).

## 7. Rectification

- **Demande → établissement**, objet « Demande de rectification · {{student.name}} » : {{company.name}} demande à rectifier la cotation : {{current_total}}/20 → {{proposed_total}}/20. Motif : {{reason}}. {{justification}}
- **Approbation → entreprise**, objet « Rectification approuvée · {{student.name}} » : la cotation est déverrouillée jusqu’au {{unlock_until}}. Enregistrez la note corrigée : elle sera retransmise et reverrouillée automatiquement.
- **Refus → entreprise**, objet « Rectification refusée · {{student.name}} » : motif {{decision_note}}. La cotation reste verrouillée.
- **Rectification appliquée → établissement**, objet « Cotation rectifiée · {{student.name}} » : {{before}}/20 → {{after}}/20 ({{mention}}). La cotation est de nouveau verrouillée et attend votre validation académique.

## 8. Messagerie maître de stage → destinataire

**Objet :** {{Groupe de stagiaires | Stage de {{student.name}}}} · message de {{sender}}
> {{body}}
> — Répondez depuis votre espace STEP-Up > Messagerie stages.
