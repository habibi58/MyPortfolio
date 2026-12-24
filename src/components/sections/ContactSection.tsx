// Contact Section Component
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Phone, MapPin, Send, Clock, CheckCircle2, Handshake } from 'lucide-react';
import { portfolioOwner } from '../../data';
import toast from 'react-hot-toast';
import { Reveal, RevealWords } from '../ui/Reveal/Reveal';

export const ContactSection = () => {
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) {
      toast.error('Please fill in all fields');
      return;
    }

    setIsLoading(true);

    try {
      // Try to call the API endpoint
      const response = await fetch('/api/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          message: formData.message,
        }),
      });

      if (!response.ok) {
        // Try to parse error, if that fails use status text
        let errorMessage = 'Failed to send message';
        try {
          const error = await response.json();
          errorMessage = error.error || errorMessage;
        } catch {
          errorMessage = response.statusText || errorMessage;
        }
        throw new Error(errorMessage);
      }

      toast.success("Message sent! Thank you for reaching out. I'll get back to you within 24 hours and will send my response to the email address you provided.");
      setFormData({ name: '', email: '', message: '' });
    } catch (err) {
      console.error('Send error:', err);
      // fetch() rejects with a TypeError when the request never reached the server.
      // Keep the form filled in so the visitor can retry without retyping.
      const message = err instanceof TypeError
        ? `Couldn't reach the server, so your message was not sent. Please try again or email ${portfolioOwner.email}.`
        : err instanceof Error && err.message
          ? err.message
          : 'Something went wrong. Please try again.';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const contactMethods = [
    { icon: Mail,   label: 'Email',    value: portfolioOwner.email    },
    { icon: Phone,  label: 'Phone',    value: portfolioOwner.phone    },
    { icon: MapPin, label: 'Location', value: portfolioOwner.location },
  ];

  const cardSurface: React.CSSProperties = {
    background: 'rgba(255,255,255,0.08)',
    border: '1px solid rgba(255,255,255,0.14)',
    padding: '8px',
  };

  const inputSurface: React.CSSProperties = {
    background: 'rgba(255,255,255,0.08)',
    border: '1px solid rgba(255,255,255,0.14)',
  };

  return (
    <section id="contact" className="relative mb-12 mt-8 bg-black py-12 md:mb-16 md:mt-16 md:py-24">
      <div className="container-custom relative">
        <div
          className="grid min-w-0 grid-cols-1 items-start gap-8 xl:grid-cols-2 xl:gap-10"
        >
          {/* ── LEFT column ── */}
          <div className="flex min-w-0 flex-col gap-8">
            <div className="flex min-w-0 flex-col gap-8">

              {/* Work availability badge */}
              <Reveal>
                <div
                  className="inline-flex items-center gap-4 rounded-full w-fit"
                  style={{
                    background: 'rgba(239,68,68,0.12)',
                    border: '1px solid rgba(239,68,68,0.3)',
                    padding: '8px 12px',
                  }}
                >
                  <span className="relative flex h-3.5 w-3.5">
                    <span
                      className="relative inline-flex rounded-full h-3.5 w-3.5"
                      style={{ background: '#ef4444' }}
                    />
                  </span>
                  <span className="text-sm font-semibold" style={{ color: '#f87171' }}>
                    Currently busy at Accenture
                  </span>
                </div>
              </Reveal>

              {/* Headline */}
              <Reveal>
                <h2 className="mb-5 text-4xl font-bold leading-tight text-white">
                  <RevealWords text="Let's work" /><br />
                  <RevealWords text="together." skip={2} />
                </h2>
                <p className="text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.5)' }}>
                  I'm currently busy with my work at Accenture and unavailable for new projects.
                  You can still leave a message, and I'll get back to you when I'm available.
                </p>
              </Reveal>

              {/* Contact rows */}
              <Reveal className="flex flex-col gap-3">
                {contactMethods.map((method, index) => {
                  const Icon = method.icon;
                  const isEmail = method.label === 'Email';
                  const isPhone = method.label === 'Phone';
                  const href = isEmail ? `mailto:${method.value}` : isPhone ? `tel:${method.value}` : undefined;
                  
                  return (
                    <motion.div
                      key={index}
                      whileHover={{ x: 4 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                      className="flex items-center gap-4 p-4 rounded-xl transition-all duration-300"
                      style={cardSurface}
                    >
                      <div
                        className="flex items-center justify-center w-10 h-10 rounded-lg flex-shrink-0"
                        style={{
                          background: 'rgba(91,141,238,0.15)',
                          border: '1px solid rgba(91,141,238,0.3)',
                        }}
                      >
                        <Icon size={17} style={{ color: '#5b8dee' }} />
                      </div>
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span
                          className="text-sm font-medium"
                          style={{ color: 'rgba(255,255,255,0.35)', letterSpacing: '0.1em' }}
                        >
                          {method.label.toUpperCase()}
                        </span>
                        {href ? (
                          <a
                            href={href}
                            className="-my-3 break-all py-3 text-sm font-medium transition-all hover:underline"
                            style={{ color: 'rgba(255,255,255,0.75)' }}
                          >
                            {method.value}
                          </a>
                        ) : (
                          <span className="text-sm font-medium" style={{ color: 'rgba(255,255,255,0.75)' }}>
                            {method.value}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </Reveal>

              {/* Quick facts */}
              <Reveal className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-3">
                {[
                  { icon: Clock,        text: 'Reply when available' },
                  { icon: CheckCircle2, text: 'Professional'   },
                  { icon: Handshake,    text: 'Not taking projects' },
                ].map(({ icon: Icon, text }, i) => (
                  <div
                    key={i}
                    className="flex flex-col items-center gap-2.5 py-5 px-3 rounded-xl text-center"
                    style={cardSurface}
                  >
                    <Icon size={16} style={{ color: '#5b8dee' }} />
                    <span className="text-sm font-medium" style={{ color: 'rgba(255,255,255,0.5)' }}>
                      {text}
                    </span>
                  </div>
                ))}
              </Reveal>

            </div>
          </div>

          {/* ── RIGHT column ── */}
          <div className="flex min-w-0 w-full flex-col gap-8">
            <div className="flex min-w-0 w-full flex-col gap-8">

              {/* Form card */}
              <Reveal
                className="flex w-full min-w-0 flex-col rounded-lg"
                style={{ ...cardSurface, padding: '20px', position: 'relative', zIndex: 10, display: 'block' }}
              >
                <h3 className="text-3xl font-bold text-white mb-10">Send a message</h3>

                <form id="contact-form" onSubmit={handleSubmit} className="flex flex-col gap-5">
                  <div className="grid grid-cols-1 gap-4">
                    {[
                      { label: 'YOUR NAME',     name: 'name',  type: 'text',  placeholder: 'John Doe'         },
                      { label: 'EMAIL ADDRESS', name: 'email', type: 'email', placeholder: 'john@example.com' },
                    ].map((field) => (
                      <div key={field.name}>
                        <label
                          className="mb-2 block text-sm font-medium"
                          style={{ color: 'rgba(255,255,255,0.4)', letterSpacing: '0.08em' }}
                        >
                          {field.label}
                        </label>
                        <input
                          type={field.type}
                          name={field.name}
                          value={formData[field.name as keyof typeof formData]}
                          onChange={handleChange}
                          placeholder={field.placeholder}
                          required
                          className="w-full rounded-md text-base text-white outline-none placeholder:text-slate-500 transition-all duration-200 sm:text-sm"
                          style={{ ...inputSurface, paddingLeft: '12px', paddingRight: '16px', paddingTop: '14px', paddingBottom: '14px', minHeight: '48px' }}
                          onFocus={(e) => { e.currentTarget.style.borderColor = 'rgba(91,141,238,0.6)'; }}
                          onBlur={(e)  => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.14)'; }}
                        />
                      </div>
                    ))}
                  </div>

                  <div>
                    <label
                      className="mb-2 block text-sm font-medium"
                      style={{ color: 'rgba(255,255,255,0.4)', letterSpacing: '0.08em' }}
                    >
                      MESSAGE
                    </label>
                    <textarea
                      name="message"
                      value={formData.message}
                      onChange={handleChange}
                      placeholder="Tell me about your project or opportunity..."
                      required
                      rows={5}
                      className="w-full resize-none rounded-md text-base text-white outline-none placeholder:text-slate-500 transition-all duration-200 sm:text-sm"
                      style={{ ...inputSurface, paddingLeft: '12px', paddingRight: '16px', paddingTop: '14px', paddingBottom: '14px', minHeight: '120px' }}
                      onFocus={(e) => { e.currentTarget.style.borderColor = 'rgba(91,141,238,0.6)'; }}
                      onBlur={(e)  => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.14)'; }}
                    />
                  </div>

                  <p className="text-sm" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    Mon–Fri 9am–6pm · Sat 10am–4pm · Sun urgent only
                  </p>

                  {/* Submit button */}
                  <motion.button
                    type="submit"
                    disabled={isLoading}
                    className="w-full rounded-md text-xl font-bold flex items-center justify-center gap-3 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      background: 'rgba(91,141,238,0.18)',
                      border: '1px solid rgba(91,141,238,0.45)',
                      color: '#7aabff',
                      height: '50px',
                    }}
                    onMouseEnter={(e) => {
                      if (!isLoading) {
                        e.currentTarget.style.background = 'rgba(91,141,238,0.3)';
                        e.currentTarget.style.boxShadow = '0 0 28px rgba(91,141,238,0.25)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(91,141,238,0.18)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    {isLoading ? (
                      <>
                        <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                        </svg>
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send size={20} />
                        Send Message
                      </>
                    )}
                  </motion.button>
                </form>
              </Reveal>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
