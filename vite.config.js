import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Everything named VITE_* is readable by anyone who opens the site, so a secret Supabase key must never be there.
function rejectSecretKeys(env) {
  for (const [name, value] of Object.entries(env)) {
    if (!name.startsWith('VITE_')) continue;
    let role;
    try {
      role = JSON.parse(Buffer.from(value.split('.')[1], 'base64url').toString()).role;
    } catch {
      // Not a JWT.
    }
    if (value.startsWith('sb_secret_') || role === 'service_role') {
      throw new Error(`${name} holds a secret Supabase key, which would be public on the website. Use the publishable (or anon) key, and replace the secret one if it has been shared.`);
    }
  }
}

// Pasting the Razorpay key secret here by mistake would publish it.
function rejectRazorpaySecret({ VITE_RAZORPAY_KEY_ID: key }) {
  if (key && !/^rzp_(test|live)_/.test(key)) {
    throw new Error('VITE_RAZORPAY_KEY_ID must be the key id, which starts with rzp_test_ or rzp_live_. The key secret belongs on the backend only.');
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  rejectSecretKeys(env);
  rejectRazorpaySecret(env);
  return {
    plugins: [react()],
    server: {
      // Lets the browser talk to a local backend on the same origin, so it needs no CORS setup in dev.
      proxy: env.API_PROXY_TARGET ? { '/api': { target: env.API_PROXY_TARGET, changeOrigin: true } } : undefined,
    },
  };
});
