import { useEffect } from "react";

export type LegalDoc = "privacy-policy" | "terms" | null;

interface LegalModalProps {
  doc: LegalDoc;
  onClose: () => void;
}

export function LegalModal({ doc, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doc, onClose]);

  if (!doc) return null;

  const isPrivacy = doc === "privacy-policy";

  return (
    <div
      className="tm-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div className="tm-modal-backdrop" onClick={onClose} />
      <div className="tm-modal-panel tm-modal-wide">
        <div className="tm-modal-header">
          <div className="tm-modal-title-group">
            <span className="tm-modal-kicker">Technited Minds · Legal</span>
            <h2 id="legal-modal-title" className="tm-modal-title">
              {isPrivacy ? "Privacy Policy" : "Terms & Conditions"}
            </h2>
          </div>
          <button type="button" className="tm-modal-close" onClick={onClose} aria-label="Close legal dialog">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="tm-modal-body">
          <p className="tm-legal-meta">Last Updated: February 6, 2026</p>

          {isPrivacy ? <PrivacyContent /> : <TermsContent />}
        </div>
      </div>
    </div>
  );
}

function PrivacyContent() {
  return (
    <>
      <section className="tm-legal-section">
        <h3>1. Introduction</h3>
        <p>
          Welcome to Technited Minds (&ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;us&rdquo;). We are committed to
          protecting your personal information and your right to privacy. This Privacy Policy explains how we collect,
          use, disclose, and safeguard your information when you visit our website (technitedminds.com), use our mobile
          applications on Android and iOS platforms, or engage with any of our services (collectively, the
          &ldquo;Services&rdquo;).
        </p>
        <p>
          By accessing or using our Services, you agree to the collection and use of information in accordance with this
          Privacy Policy. If you do not agree with the terms of this policy, please do not access or use our Services.
        </p>
      </section>

      <section className="tm-legal-section">
        <h3>2. Information We Collect</h3>

        <h4>2.1 Personal Information You Provide</h4>
        <p>
          We collect personal information that you voluntarily provide when you register for an account, express
          interest in our products, or contact us. This includes:
        </p>
        <ul>
          <li>
            <strong>Name:</strong> Your first and last name, used to personalize your experience and identify your
            account.
          </li>
          <li>
            <strong>Email Address:</strong> Used for account creation, authentication, communication, and sending
            important service updates, newsletters, and promotional materials (with your consent).
          </li>
          <li>
            <strong>Phone Number:</strong> Collected for account verification, two-factor authentication, customer
            support, and optional SMS notifications about service updates.
          </li>
          <li>
            <strong>Profile Information:</strong> Any additional information you choose to provide in your user profile,
            such as a profile picture, bio, or preferences.
          </li>
        </ul>

        <h4>2.2 Information Collected Automatically</h4>
        <p>When you access our Services, we automatically collect certain information from your device:</p>
        <ul>
          <li>
            <strong>Device Information:</strong> Device type, operating system (Android/iOS version), device model,
            unique device identifiers (IDFA, GAID), screen resolution, and hardware specifications.
          </li>
          <li>
            <strong>Usage Data:</strong> Pages visited, features used, time spent on each screen, click patterns,
            navigation paths, frequency and duration of sessions, and interaction with in-app elements.
          </li>
          <li>
            <strong>Log Data:</strong> IP address, browser type and version, time zone setting, browser plug-in types,
            operating system and platform, access times, referring URL, and error logs.
          </li>
          <li>
            <strong>Location Data:</strong> Approximate location derived from IP address. With your explicit consent, we
            may collect precise geolocation data from your mobile device to provide location-based features.
          </li>
          <li>
            <strong>Network Information:</strong> Internet connection type (Wi-Fi, cellular), carrier name, and network
            performance data to optimize app performance.
          </li>
        </ul>

        <h4>2.3 Information from Mobile Applications</h4>
        <p>Our Android and iOS applications may request access to the following device features:</p>
        <ul>
          <li>
            <strong>Camera:</strong> If applicable, for profile picture capture or in-app scanning features.
          </li>
          <li>
            <strong>Storage:</strong> To save files, cache data for offline access, and manage downloads.
          </li>
          <li>
            <strong>Notifications:</strong> To deliver push notifications about updates, alerts, and personalized
            content.
          </li>
          <li>
            <strong>Microphone:</strong> If applicable, for audio-related features in apps like Audio Amigos.
          </li>
          <li>
            <strong>Contacts:</strong> Only if you explicitly opt in to invite or connect with friends through the app.
          </li>
        </ul>
      </section>

      <section className="tm-legal-section">
        <h3>3. How We Use Your Information</h3>
        <p>We use the information we collect for the following purposes:</p>
        <ul>
          <li>
            <strong>Account Management:</strong> To create, maintain, and secure your user account, and to verify your
            identity.
          </li>
          <li>
            <strong>Service Delivery:</strong> To provide, operate, and improve our applications and services, including
            personalizing your experience.
          </li>
          <li>
            <strong>Communication:</strong> To send you account-related notifications, respond to your inquiries,
            provide customer support, and send marketing communications (with your consent).
          </li>
          <li>
            <strong>Analytics &amp; Improvement:</strong> To analyze usage trends, monitor the effectiveness of our
            services, diagnose technical issues, and develop new features.
          </li>
          <li>
            <strong>Security:</strong> To detect, prevent, and address fraud, unauthorized access, and other illegal
            activities, and to protect the safety of our users.
          </li>
          <li>
            <strong>Legal Compliance:</strong> To comply with applicable laws, regulations, legal processes, or
            enforceable governmental requests.
          </li>
        </ul>
      </section>

      <section className="tm-legal-section">
        <h3>4. Sharing Your Information</h3>
        <p>We do not sell your personal information. We may share your data in the following circumstances:</p>
        <ul>
          <li>
            <strong>Service Providers:</strong> We share data with trusted third-party vendors who perform services on
            our behalf, such as hosting, analytics (e.g., Google Analytics, Firebase), email delivery, payment
            processing, and customer support. These providers are contractually obligated to protect your data.
          </li>
          <li>
            <strong>Legal Requirements:</strong> We may disclose your information if required to do so by law,
            regulation, legal process, or governmental request, or when we believe disclosure is necessary to protect
            our rights, your safety, or the safety of others.
          </li>
          <li>
            <strong>Business Transfers:</strong> In the event of a merger, acquisition, reorganization, or sale of
            assets, your information may be transferred as part of that transaction. We will notify you before your
            information becomes subject to a different privacy policy.
          </li>
          <li>
            <strong>With Your Consent:</strong> We may share your information for any other purpose with your explicit
            consent.
          </li>
        </ul>
      </section>

      <section className="tm-legal-section">
        <h3>5. Data Retention</h3>
        <p>
          We retain your personal information only for as long as necessary to fulfill the purposes for which it was
          collected, including to satisfy legal, accounting, or reporting requirements. When determining the appropriate
          retention period, we consider the amount, nature, and sensitivity of the data, the potential risk of harm from
          unauthorized use or disclosure, the purposes for which we process the data, and applicable legal requirements.
        </p>
        <p>
          When your data is no longer needed, we will securely delete or anonymize it. If deletion is not immediately
          possible (for example, because data is stored in backup archives), we will securely store and isolate your
          data from further processing until deletion is possible.
        </p>
      </section>

      <section className="tm-legal-section">
        <h3>6. Your Rights &amp; Choices</h3>
        <p>
          Depending on your location and applicable data protection laws, you may have the following rights regarding
          your personal information:
        </p>
        <ul>
          <li>
            <strong>Access:</strong> You have the right to request a copy of the personal data we hold about you.
          </li>
          <li>
            <strong>Correction:</strong> You may request that we correct any inaccurate or incomplete personal data.
          </li>
          <li>
            <strong>Deletion:</strong> You may request that we delete your personal data, subject to certain legal
            exceptions (e.g., data required for legal compliance).
          </li>
          <li>
            <strong>Opt-Out of Marketing:</strong> You can unsubscribe from marketing emails by clicking the
            &ldquo;unsubscribe&rdquo; link in any marketing email, or by contacting us directly. You can disable push
            notifications through your device settings.
          </li>
          <li>
            <strong>Data Portability:</strong> You may request a machine-readable copy of your personal data to transfer
            to another service provider.
          </li>
          <li>
            <strong>Withdraw Consent:</strong> Where we rely on your consent to process your data, you may withdraw that
            consent at any time without affecting the lawfulness of prior processing.
          </li>
          <li>
            <strong>Restrict Processing:</strong> You may request that we restrict the processing of your personal data
            under certain circumstances.
          </li>
        </ul>
        <p>
          To exercise any of these rights, please contact us at <strong>hello@technitedminds.com</strong>. We will
          respond to your request within 30 days.
        </p>
      </section>

      <section className="tm-legal-section">
        <h3>7. Data Security</h3>
        <p>
          We implement appropriate technical and organizational measures to protect your personal information against
          unauthorized access, alteration, disclosure, or destruction. These measures include:
        </p>
        <ul>
          <li>Encryption of data in transit (TLS/SSL) and at rest (AES-256).</li>
          <li>Regular security assessments and vulnerability testing.</li>
          <li>Access controls and authentication mechanisms to restrict data access to authorized personnel only.</li>
          <li>Secure data storage infrastructure with industry-standard firewalls and intrusion detection systems.</li>
          <li>Employee training on data protection and security best practices.</li>
        </ul>
        <p>
          However, no method of transmission over the Internet or method of electronic storage is 100% secure. While we
          strive to protect your personal information, we cannot guarantee its absolute security.
        </p>
      </section>

      <section className="tm-legal-section">
        <h3>8. Children&rsquo;s Privacy</h3>
        <p>
          Our Services are not intended for children under the age of 13 (or such higher age as required by applicable
          law). We do not knowingly collect personal information from children under 13. If we become aware that we have
          collected personal data from a child under this age without parental consent, we will take steps to delete
          that information promptly. If you believe we may have collected information from a child under 13, please
          contact us at <strong>hello@technitedminds.com</strong>.
        </p>
      </section>

      <section className="tm-legal-section">
        <h3>9. Cookies &amp; Tracking Technologies</h3>
        <p>
          Our website and applications may use cookies, web beacons, pixels, and similar tracking technologies to
          enhance your experience. These technologies help us:
        </p>
        <ul>
          <li>Remember your preferences and settings.</li>
          <li>Understand how you interact with our Services.</li>
          <li>Analyze traffic and usage patterns to improve performance.</li>
          <li>Deliver relevant content and, where applicable, personalized advertisements.</li>
        </ul>
        <p>
          You can control cookie preferences through your browser settings. Please note that disabling cookies may
          affect the functionality of certain features of our Services.
        </p>
      </section>

      <section className="tm-legal-section">
        <h3>10. Third-Party Links</h3>
        <p>
          Our Services may contain links to third-party websites, applications, or services that are not operated by us.
          We have no control over, and assume no responsibility for, the content, privacy policies, or practices of any
          third-party sites or services. We strongly advise you to review the privacy policy of every site you visit.
        </p>
      </section>

      <section className="tm-legal-section">
        <h3>11. International Data Transfers</h3>
        <p>
          Your information may be transferred to and processed in countries other than your country of residence. These
          countries may have data protection laws that are different from those in your country. We take appropriate
          safeguards to ensure that your personal information remains protected in accordance with this Privacy Policy,
          including the use of standard contractual clauses or other legally recognized transfer mechanisms.
        </p>
      </section>

      <section className="tm-legal-section">
        <h3>12. Changes to This Privacy Policy</h3>
        <p>
          We may update this Privacy Policy from time to time to reflect changes in our practices, technology, legal
          requirements, or other factors. We will notify you of any material changes by posting the updated policy on
          this page and updating the &ldquo;Last Updated&rdquo; date above. For significant changes, we may also provide
          additional notice, such as an email notification or an in-app alert. Your continued use of our Services after
          any changes constitutes your acceptance of the updated Privacy Policy.
        </p>
      </section>

      <section className="tm-legal-section">
        <h3>13. Contact Us</h3>
        <p>
          If you have any questions, concerns, or requests regarding this Privacy Policy or our data practices, please
          contact us at:
        </p>
        <ul>
          <li>
            <strong>Email:</strong> hello@technitedminds.com
          </li>
          <li>
            <strong>Website:</strong> technitedminds.com
          </li>
        </ul>
      </section>
    </>
  );
}

function TermsContent() {
  return (
    <>
      <section className="tm-legal-section">
        <h3>1. Acceptance of Terms</h3>
        <p>
          By accessing or using any services, applications, or websites provided by Technited Minds (&ldquo;we,&rdquo;
          &ldquo;our,&rdquo; or &ldquo;us&rdquo;), including our mobile applications available on Android (Google Play
          Store) and iOS (Apple App Store), and our website at technitedminds.com (collectively, the
          &ldquo;Services&rdquo;), you agree to be bound by these Terms and Conditions (&ldquo;Terms&rdquo;). If you do
          not agree to these Terms, you must not access or use our Services.
        </p>
        <p>
          These Terms constitute a legally binding agreement between you (&ldquo;User,&rdquo; &ldquo;you,&rdquo; or
          &ldquo;your&rdquo;) and Technited Minds. We reserve the right to modify these Terms at any time, and such
          modifications will be effective immediately upon posting. Your continued use of the Services following any
          changes constitutes acceptance of the revised Terms.
        </p>
      </section>

      <section className="tm-legal-section">
        <h3>2. Account Registration</h3>
        <p>To access certain features of our Services, you may be required to create an account. When registering, you agree to:</p>
        <ul>
          <li>Provide accurate, current, and complete information, including your name, email address, and phone number.</li>
          <li>Maintain and promptly update your account information to keep it accurate and current.</li>
          <li>
            Maintain the security and confidentiality of your login credentials. You are responsible for all activities
            that occur under your account.
          </li>
          <li>
            Notify us immediately at <strong>hello@technitedminds.com</strong> if you suspect any unauthorized use of
            your account or any other breach of security.
          </li>
          <li>
            Not create more than one account per person, and not create an account on behalf of another individual
            without their express permission.
          </li>
        </ul>
        <p>
          We reserve the right to suspend or terminate your account at our discretion if we believe you have violated
          these Terms or if your account has been compromised.
        </p>
      </section>

      <section className="tm-legal-section">
        <h3>3. User Responsibilities</h3>
        <p>When using our Services, you agree that you will:</p>
        <ul>
          <li>Use the Services only for lawful purposes and in accordance with these Terms.</li>
          <li>
            Not use the Services in any way that could damage, disable, overburden, or impair our servers or networks,
            or interfere with any other party&rsquo;s use of the Services.
          </li>
          <li>
            Not attempt to gain unauthorized access to any part of the Services, other accounts, computer systems, or
            networks connected to our servers.
          </li>
          <li>
            Not use any automated means (bots, scrapers, crawlers) to access the Services or collect data without our
            prior written consent.
          </li>
          <li>
            Not upload, post, or transmit any content that is unlawful, harmful, threatening, abusive, harassing,
            defamatory, vulgar, obscene, or otherwise objectionable.
          </li>
          <li>Not impersonate any person or entity or falsely state or misrepresent your affiliation with a person or entity.</li>
          <li>Not reverse engineer, decompile, disassemble, or otherwise attempt to derive the source code of our applications.</li>
          <li>Comply with all applicable local, state, national, and international laws and regulations.</li>
        </ul>
      </section>

      <section className="tm-legal-section">
        <h3>4. Intellectual Property</h3>
        <p>
          All content, features, and functionality of our Services, including but not limited to text, graphics, logos,
          icons, images, audio clips, software, and the compilation thereof, are the exclusive property of Technited
          Minds or its licensors and are protected by copyright, trademark, patent, trade secret, and other intellectual
          property laws.
        </p>
        <ul>
          <li>
            You are granted a limited, non-exclusive, non-transferable, revocable license to access and use the Services
            for personal, non-commercial purposes only.
          </li>
          <li>
            You may not reproduce, distribute, modify, create derivative works from, publicly display, publicly perform,
            republish, download, store, or transmit any material from our Services without our prior written consent.
          </li>
          <li>
            Our name, logo, and all related names, logos, product and service names, designs, and slogans are trademarks
            of Technited Minds. You may not use these marks without our prior written permission.
          </li>
        </ul>
      </section>

      <section className="tm-legal-section">
        <h3>5. Mobile Application Usage</h3>
        <p>When you download and use our mobile applications on Android or iOS devices, the following additional terms apply:</p>
        <ul>
          <li>
            <strong>App Store Compliance:</strong> Your use of our apps is also subject to the terms and policies of the
            respective app store (Google Play Store or Apple App Store) from which you downloaded the application.
          </li>
          <li>
            <strong>Device Permissions:</strong> Our apps may request access to certain device features (camera,
            microphone, storage, contacts, notifications, location). You may grant or deny these permissions through
            your device settings. Denying certain permissions may limit app functionality.
          </li>
          <li>
            <strong>Updates:</strong> We may release updates to our applications from time to time. We recommend keeping
            your app updated to the latest version for the best experience and security. Some updates may be required
            for continued use of the Services.
          </li>
          <li>
            <strong>Offline Use:</strong> Certain features may be available offline, but full functionality typically
            requires an active internet connection.
          </li>
          <li>
            <strong>Data Usage:</strong> Use of our mobile applications may consume data from your mobile data plan. You
            are responsible for any data charges incurred.
          </li>
        </ul>
      </section>

      <section className="tm-legal-section">
        <h3>6. User-Generated Content</h3>
        <p>Certain features of our Services may allow you to submit, upload, or share content. By submitting content through our Services, you:</p>
        <ul>
          <li>
            Grant Technited Minds a worldwide, non-exclusive, royalty-free, transferable license to use, reproduce,
            modify, adapt, publish, translate, and distribute your content in connection with the Services.
          </li>
          <li>
            Represent and warrant that you own or have the necessary rights and permissions to submit the content and to
            grant the above license.
          </li>
          <li>Acknowledge that we are not responsible for the accuracy, safety, or legality of content posted by users.</li>
        </ul>
        <p>We reserve the right to remove any user-generated content at our sole discretion without notice.</p>
      </section>

      <section className="tm-legal-section">
        <h3>7. Payments &amp; Subscriptions</h3>
        <p>Some of our Services may be offered on a subscription basis or may include in-app purchases:</p>
        <ul>
          <li>
            <strong>Pricing:</strong> All prices are displayed in the applicable currency at the time of purchase. We
            reserve the right to change pricing at any time, with notice to existing subscribers.
          </li>
          <li>
            <strong>Billing:</strong> Subscription fees are billed in advance on a recurring basis (monthly or annually,
            as selected). Payment is processed through the respective app store or our designated payment processor.
          </li>
          <li>
            <strong>Cancellation:</strong> You may cancel your subscription at any time through your app store account
            settings or by contacting us. Cancellation takes effect at the end of the current billing period. No refunds
            are provided for partial billing periods.
          </li>
          <li>
            <strong>Free Trials:</strong> If we offer a free trial, you will not be charged during the trial period.
            Unless you cancel before the trial ends, your subscription will automatically convert to a paid
            subscription.
          </li>
          <li>
            <strong>Refunds:</strong> Refund policies are subject to the policies of the respective app store (Google
            Play or Apple App Store). For web-based purchases, refund requests may be submitted within 14 days of
            purchase.
          </li>
        </ul>
      </section>

      <section className="tm-legal-section">
        <h3>8. Limitation of Liability</h3>
        <p>To the maximum extent permitted by applicable law:</p>
        <ul>
          <li>
            Our Services are provided on an &ldquo;AS IS&rdquo; and &ldquo;AS AVAILABLE&rdquo; basis, without warranties
            of any kind, either express or implied, including but not limited to implied warranties of merchantability,
            fitness for a particular purpose, and non-infringement.
          </li>
          <li>
            Technited Minds shall not be liable for any indirect, incidental, special, consequential, or punitive
            damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses,
            resulting from your access to or use of (or inability to access or use) the Services.
          </li>
          <li>
            In no event shall our total liability to you for all claims arising from or related to the Services exceed
            the amount you have paid us in the twelve (12) months preceding the claim, or one hundred US dollars (USD
            $100), whichever is greater.
          </li>
          <li>
            We do not warrant that the Services will be uninterrupted, timely, secure, or error-free, or that defects
            will be corrected.
          </li>
        </ul>
      </section>

      <section className="tm-legal-section">
        <h3>9. Indemnification</h3>
        <p>
          You agree to defend, indemnify, and hold harmless Technited Minds, its officers, directors, employees, agents,
          and affiliates from and against any and all claims, damages, obligations, losses, liabilities, costs, or
          expenses (including reasonable attorney&rsquo;s fees) arising from:
        </p>
        <ul>
          <li>Your use of the Services.</li>
          <li>Your violation of these Terms.</li>
          <li>Your violation of any third-party rights, including intellectual property rights.</li>
          <li>Any content you submit or transmit through the Services.</li>
        </ul>
      </section>

      <section className="tm-legal-section">
        <h3>10. Termination</h3>
        <p>
          We reserve the right to suspend or terminate your access to the Services at any time, with or without cause,
          and with or without notice, including if we reasonably believe that you have violated these Terms. Upon
          termination:
        </p>
        <ul>
          <li>Your right to use the Services will immediately cease.</li>
          <li>We may delete your account and all associated data, subject to our data retention policies and legal obligations.</li>
          <li>
            All provisions of these Terms which by their nature should survive termination shall survive, including
            ownership provisions, warranty disclaimers, indemnity, and limitations of liability.
          </li>
        </ul>
        <p>
          You may terminate your account at any time by contacting us at <strong>hello@technitedminds.com</strong> or
          through the account settings within the application.
        </p>
      </section>

      <section className="tm-legal-section">
        <h3>11. Governing Law &amp; Dispute Resolution</h3>
        <p>
          These Terms shall be governed by and construed in accordance with the laws of India, without regard to its
          conflict of law provisions.
        </p>
        <ul>
          <li>
            <strong>Informal Resolution:</strong> Before filing any formal legal action, you agree to first attempt to
            resolve any dispute informally by contacting us at <strong>hello@technitedminds.com</strong>. We will
            attempt to resolve the dispute within 30 days.
          </li>
          <li>
            <strong>Arbitration:</strong> If the dispute cannot be resolved informally, both parties agree to resolve
            the matter through binding arbitration, rather than in court, except where prohibited by applicable law.
          </li>
          <li>
            <strong>Class Action Waiver:</strong> You agree that any dispute resolution proceedings will be conducted
            only on an individual basis and not in a class, consolidated, or representative action.
          </li>
        </ul>
      </section>

      <section className="tm-legal-section">
        <h3>12. Modifications to Terms</h3>
        <p>
          We reserve the right to modify or replace these Terms at any time at our sole discretion. If a revision is
          material, we will provide at least 30 days&rsquo; notice prior to any new terms taking effect. What
          constitutes a material change will be determined at our sole discretion. By continuing to access or use our
          Services after those revisions become effective, you agree to be bound by the revised Terms.
        </p>
      </section>

      <section className="tm-legal-section">
        <h3>13. Severability</h3>
        <p>
          If any provision of these Terms is held to be invalid, illegal, or unenforceable by a court of competent
          jurisdiction, the remaining provisions shall continue in full force and effect. The invalid or unenforceable
          provision shall be modified to the minimum extent necessary to make it valid and enforceable while preserving
          its original intent.
        </p>
      </section>

      <section className="tm-legal-section">
        <h3>14. Entire Agreement</h3>
        <p>
          These Terms, together with our Privacy Policy and any other legal notices or agreements published by us on the
          Services, constitute the entire agreement between you and Technited Minds regarding your use of the Services
          and supersede all prior and contemporaneous understandings, agreements, representations, and warranties.
        </p>
      </section>

      <section className="tm-legal-section">
        <h3>15. Contact Us</h3>
        <p>If you have any questions about these Terms and Conditions, please contact us at:</p>
        <ul>
          <li>
            <strong>Email:</strong> hello@technitedminds.com
          </li>
          <li>
            <strong>Website:</strong> technitedminds.com
          </li>
        </ul>
      </section>
    </>
  );
}
