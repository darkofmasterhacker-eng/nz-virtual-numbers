# Firebase Realtime Database Rules
# Copy-paste into Firebase Console → Realtime Database → Rules

```json
{
  "rules": {
    "users": {
      "$uid": {
        ".read": "auth != null && (auth.uid == $uid || root.child('admins').child(auth.uid).exists())",
        ".write": "auth != null && auth.uid == $uid",
        "history": {
          ".read": "auth != null && (auth.uid == $uid || root.child('admins').child(auth.uid).exists())",
          ".write": "auth != null && auth.uid == $uid",
          ".indexOn": ["ts"]
        },
        "numbers": {
          ".read": "auth != null && (auth.uid == $uid || root.child('admins').child(auth.uid).exists())",
          ".write": "auth != null && auth.uid == $uid",
          ".indexOn": ["createdAt", "ts"]
        }
      },
      ".read": "auth != null && root.child('admins').child(auth.uid).exists()",
      ".indexOn": ["createdAt", "lastSeen"]
    },
    "visitors": {
      ".read": "auth != null && root.child('admins').child(auth.uid).exists()",
      ".write": true,
      ".indexOn": ["ts"]
    },
    "numberLogs": {
      ".read": "auth != null && root.child('admins').child(auth.uid).exists()",
      ".write": "auth != null",
      ".indexOn": ["ts", "uid"]
    },
    "admins": {
      "$uid": {
        ".read": "auth != null && auth.uid == $uid",
        ".write": false
      }
    }
  }
}
```

## How to set Admin access

1. Go to Firebase Console → Authentication → Users
2. Create a user with your Gmail + strong password (or use existing)
3. Copy that user's UID
4. Go to Realtime Database → Data
5. Create path: `admins / <YOUR_UID>` and set value to `true`

Example:
```
admins
  └── abc123xyzUID : true
```

This way only users listed under `/admins` can read all users, visitors and numberLogs.

## Client-side ADMIN_EMAILS (optional extra layer)

In `admin-nzx7k9p2q/index.html` you can also fill the array:

```js
const ADMIN_EMAILS = [
  'youradmin@gmail.com'
];
```

Leave empty `[]` to allow any authenticated user who is also in `/admins` node (recommended: use Firebase rules as main security).

## Important Security Notes

- IVASMS API key is NEVER in frontend code. It lives only in Vercel Environment Variables.
- Admin panel path is obfuscated: `/admin-nzx7k9p2q/` (hard to guess).
- Admin panel has `noindex` meta so Google won't index it.
- Realtime Database rules must be deployed as above before going public.
- Enable Email/Password sign-in method in Firebase Authentication.
