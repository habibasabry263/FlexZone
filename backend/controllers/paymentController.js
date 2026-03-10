/**
 * Stripe Payment — إنشاء جلسة Checkout للاشتراك مع المدرب، واستقبال Webhook لتفعيل الاشتراك.
 */
import Stripe from 'stripe';
import { createPendingSubscription, activateSubscriptionById } from './subscriptionController.js';

const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

/**
 * POST /api/payment/create-checkout-session (authenticated)
 * Body: coachId, coachName, planDuration, price [, currency ]
 * ينشئ اشتراكاً pending ثم جلسة Stripe ويعيد { url }.
 */
export async function createCheckoutSession(req, res) {
  if (!stripe) {
    return res.status(503).json({ error: 'Stripe is not configured. Set STRIPE_SECRET_KEY.' });
  }
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const { coachId, coachName, planDuration, price } = req.body || {};
    if (!coachId || !coachName || price == null) {
      return res.status(400).json({ error: 'coachId, coachName, and price are required.' });
    }

    const planLabel = planDuration || '1 month';
    const amount = Number(price);
    if (amount < 0) return res.status(400).json({ error: 'Invalid price.' });

    const subscription = await createPendingSubscription({
      userId,
      coachId: String(coachId),
      planDuration: planLabel
    });
    if (!subscription) return res.status(500).json({ error: 'Failed to create pending subscription.' });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'egp',
            product_data: {
              name: `FlexZone — Subscription with ${coachName}`,
              description: `Professional fitness coaching — ${planLabel}`,
              images: []
            },
            unit_amount: Math.round(amount * 100)
          },
          quantity: 1
        }
      ],
      mode: 'payment',
      success_url: `${FRONTEND_URL}/payment-success?session_id={CHECKOUT_SESSION_ID}&coachId=${encodeURIComponent(coachId)}`,
      cancel_url: `${FRONTEND_URL}/choose-coach`,
      metadata: {
        subscriptionId: String(subscription.id),
        userId: String(userId),
        coachId: String(coachId),
        planDuration: planLabel
      }
    });

    res.json({ url: session.url, subscriptionId: subscription.id });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to create checkout session.' });
  }
}

/**
 * POST /api/payment/webhook — Stripe يرسل الأحداث هنا (يجب استخدام raw body للتحقق من التوقيع).
 */
export async function stripeWebhook(req, res) {
  if (!stripe) {
    return res.status(503).send('Stripe not configured');
  }
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.warn('STRIPE_WEBHOOK_SECRET not set; webhook verification skipped.');
  }

  let event;
  try {
    const rawBody = req.body;
    event = webhookSecret && sig
      ? stripe.webhooks.constructEvent(rawBody, sig, webhookSecret)
      : (typeof rawBody === 'object' && rawBody.id ? rawBody : null);
  } catch (err) {
    console.error('Stripe webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (!event) {
    return res.status(400).send('Webhook: no event');
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const subscriptionId = session.metadata?.subscriptionId;
    if (subscriptionId) {
      try {
        const updated = await activateSubscriptionById(subscriptionId);
        if (updated) console.log('Subscription activated via Stripe webhook:', subscriptionId);
      } catch (e) {
        console.error('Failed to activate subscription:', e);
      }
    }
  }

  res.sendStatus(200);
}
