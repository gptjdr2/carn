# Spécification de sécurité Firestore — Carnet

## 1. Invariants de données

1. **Isolation stricte par propriétaire** : Tout document (`users`, `presets`, `people`, `notes`) appartient à un unique utilisateur authentifié dont l'adresse e-mail est vérifiée (`request.auth.token.email_verified == true`). Aucun autre utilisateur ne peut lire, lister, créer, modifier ou supprimer ces documents.
2. **Intégrité des identifiants** : Tout ID de document et toute référence (`ownerId`, `personId`, `presetId`) doit être une chaîne alphanumérique (`^[a-zA-Z0-9_\-]+$`) de longueur bornée (1 à 128 caractères).
3. **Intégrité référentielle à la création** : Une note ne peut pas être créée pour un `personId` inexistant ou appartenant à un autre utilisateur. Si `presetId != "free"`, le bouton préconfiguré référencé doit exister et appartenir à l'utilisateur courant.
4. **Validation stricte des couleurs et polarités** : Toute couleur (`presets.color`, `people.color`) doit être un code hexadécimal exact de 7 caractères (`^#[0-9a-fA-F]{6}$`). Toute polarité (`notes.polarity`) doit appartenir à `['+', '-', '']`.
5. **Immuabilité des champs critiques** : Après création, `ownerId`, `createdAt`, `personId` et `presetId` ne peuvent jamais être modifiés.
6. **Horodatage serveur obligatoire** : `createdAt` (à la création) et `updatedAt` (à la création et mise à jour) doivent égaler `request.time`.
7. **Zéro champ fantôme** : Les clés autorisées sont explicitement verrouillées par `hasAll`/`hasOnly` à la création et `affectedKeys().hasOnly()` par action à la mise à jour.

## 2. Les 12 charges d'attaque (« Dirty Dozen »)

1. **Usurpation de propriétaire** : Créer un `preset` avec `ownerId: "autre_uid"` → rejeté (`ownerId == request.auth.uid`).
2. **Compte non vérifié** : Créer une `note` avec `email_verified: false` → rejeté (`email_verified == true`).
3. **Champ fantôme (Shadow Write)** : Créer un `person` avec `{ name: "Quentin", color: "#15803D", isAdmin: true }` → rejeté (`hasOnly`).
4. **Modification d'un champ immuable** : Mettre à jour une `note` en changeant `ownerId` ou `createdAt` → rejeté (`affectedKeys().hasOnly` + égalité `existing()`).
5. **Horodatage falsifié** : Créer une `note` avec `createdAt: "2020-01-01"` côté client → rejeté (`incoming().createdAt == request.time`).
6. **Orphelinat de note** : Créer une `note` avec un `personId` inexistant ou appartenant à autrui → rejeté (`exists()` + `get().data.ownerId`).
7. **Couleur invalide ou injection CSS** : Créer un `preset` avec `color: "red; background: url(...)"` → rejeté (`matches('^#[0-9a-fA-F]{6}$')`).
8. **Polarité falsifiée** : Créer une `note` avec `polarity: "admin"` → rejeté (`polarity in ['+', '-', '']`).
9. **Format de date invalide** : Créer une `note` avec `dateKey: "demain"` → rejeté (`matches('^\\d{4}-\\d{2}-\\d{2}$')`).
10. **Listage non filtré** : Exécuter une requête `list` sur `/notes` sans clause `where('ownerId', '==', uid)` → rejeté (`resource.data.ownerId == request.auth.uid`).
11. **Lecture d'un profil tiers** : Lire `/users/autre_uid` → rejeté (`isOwner(userId)`).
12. **Écriture sur chemin non déclaré** : Écrire sur `/admins/uid` ou `/test/connection` → rejeté par le filet global `match /{document=**} { allow read, write: if false; }`.
