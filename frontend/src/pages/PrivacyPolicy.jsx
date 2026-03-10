import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Lock, Eye, Database, Mail } from 'lucide-react';

const Section = ({ icon, title, children }) => (
  <section className="mb-10">
    <h2 className="flex items-center gap-3 text-xl font-bold text-white mb-4">
      {icon}
      {title}
    </h2>
    <div className="text-gray-400 space-y-2 text-sm leading-relaxed">{children}</div>
  </section>
);

const PrivacyPolicy = () => {
  return (
    <div className="min-h-screen bg-flex-dark text-white font-sans">
      <nav className="border-b border-gray-800 px-6 py-4">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <Link to="/" className="text-xl font-black italic text-flex-blue hover:opacity-90">
            FLEXZONE
          </Link>
          <Link to="/" className="text-sm text-gray-400 hover:text-white transition">Back to Home</Link>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <h1 className="text-3xl font-black mb-2">Privacy Policy</h1>
        <p className="text-gray-500 text-sm mb-10">Last updated: {new Date().toLocaleDateString('en-GB')}</p>

        <p className="text-gray-400 mb-8 leading-relaxed">
          FlexZone (&quot;we&quot;, &quot;our&quot;) is committed to protecting your privacy. This policy explains how we collect, use, and safeguard your information when you use our platform.
        </p>

        <Section icon={<Database className="w-6 h-6 text-flex-blue" />} title="Data We Collect">
          <p>We collect information you provide directly: name, email, password (hashed), profile data (weight, height, fitness goals), and optional medical notes. We also store workout plans, progress reports, chat messages, and transaction data related to the marketplace and sessions.</p>
          <p>Usage data (e.g. device type, IP) may be collected for security and improving our services.</p>
        </Section>

        <Section icon={<Eye className="w-6 h-6 text-flex-blue" />} title="How We Use Your Data">
          <p>Your data is used to deliver personalized workout and nutrition plans, connect you with coaches, process payments, send notifications, and improve our AI and analytics. We do not sell your personal data to third parties.</p>
        </Section>

        <Section icon={<Lock className="w-6 h-6 text-flex-blue" />} title="Security">
          <p>We use industry-standard measures: encrypted passwords (hashing), secure HTTPS, JWT for authentication, and role-based access. Payment data is processed by certified providers (e.g. Stripe). You can optionally enable two-factor authentication (2FA) for added security.</p>
        </Section>

        <Section icon={<Shield className="w-6 h-6 text-flex-blue" />} title="Your Rights">
          <p>You may access, correct, or request deletion of your personal data from your profile and account settings. For full deletion or data export requests, contact us. We will respond within a reasonable period as required by applicable law.</p>
        </Section>

        <Section icon={<Mail className="w-6 h-6 text-flex-blue" />} title="Contact">
          <p>For privacy-related questions or to report a concern: contact@flexzone.app (replace with your actual contact).</p>
        </Section>

        <div className="pt-8 border-t border-gray-800">
          <Link to="/" className="text-flex-blue font-bold hover:underline">← Return to FlexZone</Link>
        </div>
      </main>
    </div>
  );
};

export default PrivacyPolicy;
