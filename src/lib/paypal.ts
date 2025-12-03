import paypal from '@paypal/checkout-server-sdk';

// PayPal environment setup
function environment() {
    const clientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
        throw new Error('PayPal credentials not found in environment variables');
    }

    // Use SandboxEnvironment for testing, LiveEnvironment for production
    if (process.env.NEXT_PUBLIC_PAYPAL_MODE === 'live') {
        return new paypal.core.LiveEnvironment(clientId, clientSecret);
    }
    return new paypal.core.SandboxEnvironment(clientId, clientSecret);
}

// PayPal client
export function paypalClient() {
    return new paypal.core.PayPalHttpClient(environment());
}
