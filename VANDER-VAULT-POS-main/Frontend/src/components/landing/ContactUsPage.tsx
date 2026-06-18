import React, { useState } from 'react';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Card } from '@/app/components/ui/card';
import { Input } from '@/app/components/ui/input';
import { Textarea } from '@/app/components/ui/textarea';
import { SecondaryNavBar } from '@/components/landing/SecondaryNavBar';

interface ContactUsPageProps {
  onOpenLanding: () => void;
  onOpenAbout: () => void;
  onOpenUserManual: () => void;
  onOpenContact: () => void;
}

export const ContactUsPage: React.FC<ContactUsPageProps> = ({
  onOpenLanding,
  onOpenAbout,
  onOpenUserManual,
  onOpenContact,
}) => {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    comments: '',
  });

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  return (
    <section id="contact" className="min-h-screen bg-white">
      <SecondaryNavBar
        active="contact"
        onOpenLanding={onOpenLanding}
        onOpenAbout={onOpenAbout}
        onOpenUserManual={onOpenUserManual}
        onOpenContact={onOpenContact}
      />

      <div className="pt-24 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <Badge className="mb-4 bg-blue-50 text-blue-700 border-blue-200">Contact Us</Badge>
            <h2 className="text-4xl font-bold text-slate-900 mb-4">Get In Touch With Our Team</h2>
            <p className="text-lg text-slate-600 max-w-3xl mx-auto">
              Reach out for onboarding support, deployment help, training, or general product queries.
            </p>
          </div>

          <div className="max-w-2xl mx-auto">
            <Card className="p-6 border-slate-200">
              <h3 className="text-xl font-semibold text-slate-900 mb-4">Request Form</h3>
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
                  />
                </div>

                <div className="pt-1">
                  <Button type="submit" className="w-full">
                    Submit Request
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
};
