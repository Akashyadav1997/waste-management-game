/** Show safe, actionable Firebase errors without exposing response payloads or participant data. */
export function registrationErrorMessage(error: unknown, hi = false): string {
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
  switch (code) {
    case 'auth/configuration-not-found':
      return hi
        ? 'Firebase Authentication का सेटअप नहीं मिला। प्रोग्राम व्यवस्थापक को Firebase में Authentication शुरू करके ईमेल/पासवर्ड साइन-इन चालू करना होगा। विवरण यहीं हैं; सेटअप के बाद फिर कोशिश करें। (auth/configuration-not-found)'
        : 'Firebase Authentication is not configured for this project. The programme administrator needs to set up Authentication and enable Email/Password sign-in in Firebase Console. Your details are still here; retry after setup. (auth/configuration-not-found)';
    case 'auth/operation-not-allowed':
      return hi
        ? 'ईमेल/पासवर्ड साइन-इन बंद है। व्यवस्थापक को Firebase Authentication में इसे चालू करना होगा। विवरण यहीं हैं; इसके बाद फिर कोशिश करें। (auth/operation-not-allowed)'
        : 'Email/Password sign-in is disabled. The programme administrator needs to enable it in Firebase Authentication. Your details are still here; retry once it is enabled. (auth/operation-not-allowed)';
    case 'permission-denied':
      return hi
        ? 'Firestore ने सहेजने की अनुमति नहीं दी। व्यवस्थापक को पंजीकरण के सुरक्षा नियम जाँचने होंगे। विवरण यहीं हैं। (permission-denied)'
        : 'Firestore denied access. The programme administrator needs to check the deployed registration security rules. Your details are still here. (permission-denied)';
    case 'auth/invalid-api-key':
    case 'auth/app-not-authorized':
      return hi
        ? 'Firebase ऐप कॉन्फ़िगरेशन स्वीकार नहीं हुआ। व्यवस्थापक को प्रोजेक्ट की वेब ऐप सेटिंग जाँचनी होगी। विवरण यहीं हैं।'
        : 'Firebase did not accept this app configuration. The programme administrator needs to check the project’s web app settings. Your details are still here.';
    default:
      return hi
        ? 'अभी सहेजने की पुष्टि नहीं हो सकी। तुम्हारे विवरण और स्थानीय प्रगति सुरक्षित हैं। कनेक्शन जाँचकर फिर कोशिश करो।'
        : 'We could not confirm the save. Your details and local progress are still here. Check your connection and try again.';
  }
}
