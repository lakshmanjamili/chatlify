export default function HomePage() {
  return (
    <main className="px-6 py-16">
      {/* Floating demo widget injection */}
      <script dangerouslySetInnerHTML={{ __html: `
        (function(){
          var s=document.createElement('script');
          s.src='/widget.js'; s.defer=true; s.onload=function(){
            var ts=Date.now(); var token='';
            if (window.Chatlify) window.Chatlify.init({ projectId: 'demo', token: token });
          }; document.head.appendChild(s);
        })();
      ` }} />
      <section className="max-w-6xl mx-auto text-center brand-glow">
        <div className="relative mx-auto w-full max-w-4xl">
          <div className="absolute -inset-32 blur-3xl opacity-50 bg-gradient-to-tr from-brand-700/40 via-brand-500/40 to-cyan-400/30 rounded-full" />
          <p className="relative uppercase tracking-widest text-xs text-white/60">Chatlabz.ai</p>
          <h1 className="relative text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight mt-2">
            Add AI Chat to Your Website in 5 Minutes
          </h1>
        </div>
        <p className="mt-6 text-neutral-300 max-w-2xl mx-auto">
          Transform your website with an intelligent chatbot that answers questions, captures leads, and delights your visitors. No coding required.
        </p>
        <div className="mt-8 flex items-center justify-center gap-4">
          <a href="/sign-up" className="px-5 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 transition glow font-semibold">Start 7-Day Free Trial</a>
          <a href="#demo" className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 transition font-semibold">See Live Demo ↓</a>
        </div>
        <div className="mt-3 text-xs text-white/60">No credit card required • Setup in minutes</div>

        <div className="mt-14 grid md:grid-cols-3 gap-6">
          <div className="glass rounded-2xl p-6 text-left">
            <h3 className="font-semibold text-lg mb-2">Instant Setup</h3>
            <p className="text-neutral-300">Copy & paste one line of code. Your AI assistant is live in seconds.</p>
          </div>
          <div className="glass rounded-2xl p-6 text-left">
            <h3 className="font-semibold text-lg mb-2">24/7 Lead Capture</h3>
            <p className="text-neutral-300">Never miss a potential customer. Capture and qualify leads automatically.</p>
          </div>
          <div className="glass rounded-2xl p-6 text-left">
            <h3 className="font-semibold text-lg mb-2">Real-Time Analytics</h3>
            <p className="text-neutral-300">Track conversations, measure engagement, and optimize performance.</p>
          </div>
        </div>
      </section>

      <section id="demo" className="max-w-6xl mx-auto mt-20 grid lg:grid-cols-2 gap-8">
        <div className="glass rounded-2xl p-6">
          <h2 className="text-xl font-semibold mb-4">Try Our Live Demo</h2>
          <p className="text-sm text-neutral-300 mb-4">Click the chat button in the bottom right to experience ChatWidget in action</p>
          <ul className="text-sm text-neutral-300 space-y-1 mb-4">
            <li>• Answer visitor questions instantly</li>
            <li>• Capture lead information</li>
            <li>• Provide business hours & contact</li>
            <li>• Book appointments</li>
          </ul>
          <h3 className="font-semibold mb-2">Customization options:</h3>
          <ul className="text-sm text-neutral-300 space-y-1">
            <li>• Match your brand colors</li>
            <li>• Custom welcome messages</li>
            <li>• Train on your data</li>
            <li>• Multiple language support</li>
          </ul>
        </div>
        <div className="glass rounded-2xl p-6">
          <h2 className="text-xl font-semibold mb-4">Embed code</h2>
          <pre className="text-sm bg-black/40 p-4 rounded-xl overflow-x-auto">
{`<script src="https://your-domain/widget.js" defer></script>
<script>
  const ts = Date.now();
  const token = 'SIGN_ON_SERVER';
  window.Chatlify && window.Chatlify.init({ projectId: 'YOUR_PROJECT_ID', token })
</script>`}
          </pre>
          <p className="mt-3 text-neutral-400 text-sm">Allowlist your domain and paste this into your site footer.</p>
          <div className="mt-6 aspect-[9/12] rounded-xl border border-white/10 overflow-hidden">
            <iframe className="w-full h-full" src="/widget?projectId=demo" />
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto mt-20">
        <h2 className="text-2xl font-bold mb-4">Simple, Transparent Pricing</h2>
        <div className="glass rounded-2xl p-6">
          <div className="text-4xl font-extrabold">$25</div>
          <div className="text-sm text-white/60">per month • SaaS plan</div>
          <ul className="text-sm text-neutral-300 space-y-1 mt-4">
            <li>• 7-day free trial (no credit card)</li>
            <li>• Unlimited conversations</li>
            <li>• Unlimited leads captured</li>
            <li>• Custom branding</li>
            <li>• Analytics dashboard</li>
            <li>• Use your own OpenRouter API key</li>
          </ul>
          <div className="mt-6 flex gap-3">
            <a href="/sign-up" className="px-5 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 transition glow font-semibold">Start Your Free Trial</a>
            <a href="#faq" className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 transition font-semibold">Read FAQ</a>
          </div>
        </div>
      </section>

      <section id="faq" className="max-w-5xl mx-auto mt-20">
        <h2 className="text-2xl font-bold mb-6">Frequently Asked Questions</h2>
        <div className="space-y-4">
          <div className="glass rounded-2xl p-5">
            <div className="font-semibold">How does the 7-day trial work?</div>
            <p className="text-sm text-neutral-300 mt-1">Start using ChatWidget immediately with full features for 7 days. No credit card required. After the trial, continue at $25/month.</p>
          </div>
          <div className="glass rounded-2xl p-5">
            <div className="font-semibold">What is OpenRouter?</div>
            <p className="text-sm text-neutral-300 mt-1">OpenRouter provides access to various AI models (GPT-4, Claude, etc.). You bring your own API key, giving you full control over costs and model selection. We never see or store your key.</p>
          </div>
          <div className="glass rounded-2xl p-5">
            <div className="font-semibold">Is the widget secure?</div>
            <p className="text-sm text-neutral-300 mt-1">Each embed is signed with a time‑bound token tied to your domain to prevent unauthorized reuse.</p>
          </div>
          <div className="glass rounded-2xl p-5">
            <div className="font-semibold">How quickly can I set this up?</div>
            <p className="text-sm text-neutral-300 mt-1">Most users have their chatbot live in under 5 minutes. Just sign up, configure your bot, and copy one line of code to your website.</p>
          </div>
        </div>
      </section>
    </main>
  );
}


