# Firebase Realtime Database Rules

Firebase Console → Realtime Database → Rules → Paste → Publish

```json
{
  "rules": {
    "users": {
      "$uid": {
        ".read": "auth != null && (auth.uid == $uid || root.child('users').child(auth.uid).child('role').val() === 'admin')",
        ".write": "auth != null && (auth.uid == $uid || root.child('users').child(auth.uid).child('role').val() === 'admin')",
        "numbers": {
          ".read": "auth != null && (auth.uid == $uid || root.child('users').child(auth.uid).child('role').val() === 'admin')",
          ".write": "auth != null && auth.uid == $uid"
        }
      }
    },
    "orders": {
      ".read": "auth != null && root.child('users').child(auth.uid).child('role').val() === 'admin'",
      ".write": "auth != null",
      ".indexOn": ["createdAt"]
    },
    "visitors": {
      ".read": "auth != null && root.child('users').child(auth.uid).child('role').val() === 'admin'",
      ".write": true,
      ".indexOn": ["time"]
    },
    "logins": {
      ".read": "auth != null && root.child('users').child(auth.uid).child('role').val() === 'admin'",
      ".write": "auth != null",
      ".indexOn": ["time"]
    }
  }
}
```

## Admin setup (important)

1. Firebase Console → Authentication → Add user (your Gmail + password)
2. Open the hidden admin URL and login with that Gmail
3. First login will set `role: "admin"` on that user
4. Normal users stay `role: "user"` and cannot open admin data

## Hidden admin path

```
/nz-x7k9m2p/
```

Do not link this from the public site. Only you should know the path.
