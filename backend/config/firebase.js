const admin = require('firebase-admin');

// Only initialize once
if (!admin.apps.length) {
    try {
        let accountString = process.env.FIREBASE_SERVICE_ACCOUNT || '{}';
        
        // If the string seems to be a JSON string wrapped in quotes and escaped
        if (accountString.includes('\\"')) {
            // Remove wrapping quotes if they exist
            if (accountString.trim().startsWith('"') && accountString.trim().endsWith('"')) {
                accountString = accountString.trim().slice(1, -1);
            }
            // Unescape quotes and backslashes
            accountString = accountString.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
        }

        // Sometimes developers escape the braces too: \{ or \}
        accountString = accountString.replace(/\\\{/g, '{').replace(/\\\}/g, '}');
        
        // Handle literal \n if present in the private key
        if (accountString.includes('\\n')) {
            accountString = accountString.replace(/\\n/g, '\n');
        }

        let serviceAccount;
        try {
            serviceAccount = JSON.parse(accountString);
        } catch (e) {
            // Final attempt: if it's still not valid, try to extract the JSON part
            const jsonMatch = accountString.match(/\{.*\}/s);
            if (jsonMatch) {
                try {
                    serviceAccount = JSON.parse(jsonMatch[0]);
                } catch (innerE) {
                    throw e; // throw the original error if this also fails
                }
            } else {
                throw e;
            }
        }
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
        });
        console.log('🔔 Firebase Admin initialized');
    } catch (err) {
        console.warn('⚠️ Firebase Admin not initialized (missing or invalid FIREBASE_SERVICE_ACCOUNT):', err.message);
        // Log a bit more info to help debugging (but mask secret content)
        const raw = (process.env.FIREBASE_SERVICE_ACCOUNT || '').substring(0, 50);
        console.warn(`Partial ENV value: ${raw}...`);
    }
}

module.exports = admin;
