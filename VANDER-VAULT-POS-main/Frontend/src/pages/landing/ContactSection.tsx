import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { getContactErrorMessage, submitContactForm } from '@/services/contactService';

export const ContactSection: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    comments: '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    try {
      const message = await submitContactForm(formData);
      toast.success(message);
      setFormData({ name: '', phone: '', email: '', comments: '' });
    } catch (err) {
      toast.error(getContactErrorMessage(err, 'Could not submit your request. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="contact" className="scroll-mt-24 bg-white py-20 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 text-center">
          <Badge className="mb-4 border-blue-200 bg-blue-50 text-blue-700">Contact Us</Badge>
          <h2 className="mb-4 text-4xl font-bold text-slate-900">Get In Touch With Our Team</h2>
          <p className="mx-auto max-w-3xl text-lg text-slate-600">
            Reach out for onboarding support, deployment help, training, or general product queries.
          </p>
        </div>

        <div className="mx-auto max-w-2xl">
          <Card className="border-slate-200 p-6">
            <h3 className="mb-4 text-xl font-semibold text-slate-900">Request Form</h3>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label htmlFor="contact-name" className="text-sm font-medium text-slate-700">
                  Name
                </label>
                <Input
                  id="contact-name"
                  value={formData.name}
                  onChange={(event) =>
                    setFormData((prev) => ({ ...prev, name: event.target.value }))
                  }
                  placeholder="Enter your full name"
                  required
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="contact-phone" className="text-sm font-medium text-slate-700">
                  Phone Number
                </label>
                <Input
                  id="contact-phone"
                  value={formData.phone}
                  onChange={(event) =>
                    setFormData((prev) => ({ ...prev, phone: event.target.value }))
                  }
                  placeholder="Enter your phone number"
                  required
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="contact-email" className="text-sm font-medium text-slate-700">
                  Email
                </label>
                <Input
                  id="contact-email"
                  type="email"
                  value={formData.email}
                  onChange={(event) =>
                    setFormData((prev) => ({ ...prev, email: event.target.value }))
                  }
                  placeholder="Enter your email address"
                  required
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="contact-comments" className="text-sm font-medium text-slate-700">
                  Comments / Description
                </label>
                <Textarea
                  id="contact-comments"
                  value={formData.comments}
                  onChange={(event) =>
                    setFormData((prev) => ({ ...prev, comments: event.target.value }))
                  }
                  placeholder="Enter your message"
                  className="min-h-24"
                  required
                  disabled={loading}
                />
              </div>

              <div className="pt-1">
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    'Submit Request'
                  )}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </section>
  );
};
