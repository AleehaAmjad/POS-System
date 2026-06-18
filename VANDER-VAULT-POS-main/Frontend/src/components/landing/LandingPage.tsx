import React from 'react';
import { Button } from '@/app/components/ui/button';
import { Card } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import {
  ShoppingCart,
  Package,
  Factory,
  Users,
  DollarSign,
  FileText,
  Shield,
  Zap,
  BarChart3,
  Clock,
  Check,
  ArrowRight,
  Star,
} from 'lucide-react';

interface LandingPageProps {
  onLogin: () => void;
  onRegister: () => void;
  onOpenAbout: () => void;
  onOpenUserManual: () => void;
  onOpenContact: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onLogin,
  onRegister,
  onOpenAbout,
  onOpenUserManual,
  onOpenContact,
}) => {
  const features = [
    {
      icon: ShoppingCart,
      title: 'Sales & POS',
      description: 'Complete point-of-sale system with invoice generation, discounts, and multiple payment methods',
    },
    {
      icon: Package,
      title: 'Inventory Management',
      description: 'Real-time stock tracking, warehouse management, batch tracking, and automated reordering',
    },
    {
      icon: Factory,
      title: 'Manufacturing',
      description: 'Bill of Materials, production orders, WIP tracking, and comprehensive costing analysis',
    },
    {
      icon: Users,
      title: 'HR & Payroll',
      description: 'Employee management, attendance tracking, leave management, and automated payroll processing',
    },
    {
      icon: DollarSign,
      title: 'Accounting',
      description: 'Complete accounting suite with journals, ledgers, trial balance, and financial reports',
    },
    {
      icon: FileText,
      title: 'Tax & Compliance',
      description: 'Automated tax calculations, compliance reports, and regulatory requirement management',
    },
  ];

  const pricingPlans = [
    {
      name: 'Starter',
      price: '$49',
      period: '/month',
      description: 'Perfect for small businesses',
      features: [
        'Up to 5 users',
        'Basic POS & Sales',
        'Inventory Management',
        'Email Support',
        'Mobile App Access',
      ],
    },
    {
      name: 'Business',
      price: '$149',
      period: '/month',
      description: 'For growing businesses',
      features: [
        'Up to 25 users',
        'All Starter features',
        'Manufacturing Module',
        'HR & Payroll',
        'Priority Support',
        'Advanced Analytics',
        'Multi-branch Support',
      ],
      popular: true,
    },
    {
      name: 'Enterprise',
      price: 'Custom',
      period: '',
      description: 'For large organizations',
      features: [
        'Unlimited users',
        'All Business features',
        'Custom Integration',
        'Dedicated Account Manager',
        'SLA Guarantee',
        'White-label Option',
        'On-premise Deployment',
      ],
    },
  ];

  const roles = [
    { name: 'Super Admin', description: 'Full system control and global analytics' },
    { name: 'Admin', description: 'Branch management and reporting' },
    { name: 'Cashier', description: 'Sales and customer management' },
    { name: 'Inventory Officer', description: 'Stock and warehouse control' },
    { name: 'Manufacturing Manager', description: 'Production and BOM management' },
  ];

  const testimonials = [
    {
      name: 'Sarah Johnson',
      role: 'CEO, TechRetail Inc',
      content: 'This POS system transformed our business operations. Everything we need in one place.',
      rating: 5,
    },
    {
      name: 'Michael Chen',
      role: 'Operations Manager',
      content: 'The manufacturing module alone saved us 40% on production tracking time.',
      rating: 5,
    },
    {
      name: 'Emily Rodriguez',
      role: 'Finance Director',
      content: 'Accounting and tax compliance made easy. Our audits now take half the time.',
      rating: 5,
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-slate-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm fixed top-0 left-0 right-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-teal-500 rounded-lg flex items-center justify-center">
                <ShoppingCart className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-semibold text-slate-900">Vv POS</span>
            </div>
            <nav className="hidden md:flex space-x-8">
              <a href="#features" className="text-slate-600 hover:text-slate-900">Features</a>
              <a href="#pricing" className="text-slate-600 hover:text-slate-900">Pricing</a>
              <a
                href="#about"
                className="text-slate-600 hover:text-slate-900"
                onClick={(event) => {
                  event.preventDefault();
                  onOpenAbout();
                }}
              >
                About
              </a>
              <a
                href="#contact"
                className="text-slate-600 hover:text-slate-900"
                onClick={(event) => {
                  event.preventDefault();
                  onOpenContact();
                }}
              >
                Contact
              </a>
              <a
                href="#user-manual"
                className="text-slate-600 hover:text-slate-900"
                onClick={(event) => {
                  event.preventDefault();
                  onOpenUserManual();
                }}
              >
                User Manual
              </a>
            </nav>
            <div className="flex items-center space-x-3">
              <Button variant="ghost" onClick={onLogin}>Login</Button>
              <Button onClick={onOpenContact}>Get Started</Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <Badge className="mb-4 bg-blue-50 text-blue-700 border-blue-200">
             VendorVault POS System
          </Badge>
          <h1 className="text-5xl md:text-6xl font-bold text-slate-900 mb-6">
            Complete Business Management
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-teal-600">
              In One Platform
            </span>
          </h1>
          <p className="text-xl text-slate-600 mb-8 max-w-3xl mx-auto">
            Streamline your sales, inventory, manufacturing, HR, and accounting operations with our integrated POS system.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" onClick={onOpenContact} className="text-lg px-8">
              Start Free Trial <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
            <Button size="lg" variant="outline" className="text-lg px-8">
              Request Demo
            </Button>
          </div>
          {/*<div className="mt-12 flex items-center justify-center gap-8 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <Check className="w-5 h-5 text-green-600" />
              <span>Get in System</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-5 h-5 text-green-600" />
              <span>14-day free trial</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-5 h-5 text-green-600" />
              <span>Cancel anytime</span>
            </div>
          </div>*/}
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">
              Everything Your Business Needs
            </h2>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto">
              Powerful modules that work together seamlessly to run your entire operation
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="p-6 hover:shadow-lg transition-shadow border-slate-200">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-teal-500 rounded-lg flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-2">{feature.title}</h3>
                <p className="text-slate-600">{feature.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-bold text-slate-900 mb-6">
                Role-Based Access for Every Team Member
              </h2>
              <p className="text-lg text-slate-600 mb-8">
                Secure, customizable permissions ensure each user sees exactly what they need—nothing more, nothing less.
              </p>
              <div className="space-y-4">
                {roles.map((role, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Check className="w-4 h-4 text-green-600" />
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900">{role.name}</div>
                      <div className="text-slate-600">{role.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <Card className="p-6 text-center border-slate-200">
                <Shield className="w-10 h-10 text-blue-600 mx-auto mb-3" />
                <div className="text-3xl font-bold text-slate-900 mb-1">Bank-Grade</div>
                <div className="text-slate-600">Security</div>
              </Card>
              <Card className="p-6 text-center border-slate-200">
                <Zap className="w-10 h-10 text-teal-600 mx-auto mb-3" />
                <div className="text-3xl font-bold text-slate-900 mb-1">99.9%</div>
                <div className="text-slate-600">Uptime</div>
              </Card>
              <Card className="p-6 text-center border-slate-200">
                <BarChart3 className="w-10 h-10 text-purple-600 mx-auto mb-3" />
                <div className="text-3xl font-bold text-slate-900 mb-1">Real-Time</div>
                <div className="text-slate-600">Analytics</div>
              </Card>
              <Card className="p-6 text-center border-slate-200">
                <Clock className="w-10 h-10 text-orange-600 mx-auto mb-3" />
                <div className="text-3xl font-bold text-slate-900 mb-1">24/7</div>
                <div className="text-slate-600">Support</div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">
              Simple, Transparent Pricing
            </h2>
            <p className="text-xl text-slate-600">
              Choose the plan that fits your business size
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {pricingPlans.map((plan, index) => (
              <Card 
                key={index} 
                className={`p-8 ${plan.popular ? 'border-2 border-blue-500 shadow-xl scale-105' : 'border-slate-200'}`}
              >
                {plan.popular && (
                  <Badge className="mb-4 bg-blue-500 text-white">Most Popular</Badge>
                )}
                <h3 className="text-2xl font-bold text-slate-900 mb-2">{plan.name}</h3>
                <div className="mb-4">
                  <span className="text-4xl font-bold text-slate-900">{plan.price}</span>
                  <span className="text-slate-600">{plan.period}</span>
                </div>
                <p className="text-slate-600 mb-6">{plan.description}</p>
                <Button 
                  className="w-full mb-6" 
                  variant={plan.popular ? 'default' : 'outline'}
                >
                  Get Started
                </Button>
                <ul className="space-y-3">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                      <span className="text-slate-600">{feature}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">
              Trusted by Growing Businesses
            </h2>
            <p className="text-xl text-slate-600">
              See what our customers have to say
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="p-6 border-slate-200">
                <div className="flex gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="text-slate-700 mb-4 italic">"{testimonial.content}"</p>
                <div>
                  <div className="font-semibold text-slate-900">{testimonial.name}</div>
                  <div className="text-sm text-slate-600">{testimonial.role}</div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-blue-600 to-teal-600">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-white mb-6">
            Ready to Transform Your Business?
          </h2>
          <p className="text-xl text-blue-50 mb-8">
           {/* Join thousands of businesses already using Vv POS
          */}</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" variant="secondary" onClick={onOpenContact} className="text-lg px-8">
              Start Free Trial
            </Button>
            <Button size="lg" variant="outline" className="text-lg px-8 bg-white/10 text-white border-white hover:bg-white/20">
              Schedule Demo
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="bg-slate-900 text-slate-300 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-teal-500 rounded-lg flex items-center justify-center">
                  <ShoppingCart className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-semibold text-white">Vv POS</span>
              </div>
              <p className="text-sm">Complete business management solution for modern enterprises </p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Product</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#features" className="hover:text-white">Features</a></li>
                <li><a href="#pricing" className="hover:text-white">Pricing</a></li>
                <li><a href="#" className="hover:text-white">Integrations</a></li>
                <li><a href="#" className="hover:text-white">API</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Company</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <a
                    href="#about"
                    className="hover:text-white"
                    onClick={(event) => {
                      event.preventDefault();
                      onOpenAbout();
                    }}
                  >
                    About Us
                  </a>
                </li>
                <li><a href="#" className="hover:text-white">Careers</a></li>
                <li><a href="#" className="hover:text-white">Blog</a></li>
                <li>
                  <a
                    href="#contact"
                    className="hover:text-white"
                    onClick={(event) => {
                      event.preventDefault();
                      onOpenContact();
                    }}
                  >
                    Contact
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Legal</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-white">Terms of Service</a></li>
                <li><a href="#" className="hover:text-white">Security</a></li>
                <li><a href="#" className="hover:text-white">Compliance</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 pt-8 text-sm text-center">
            <p>&copy; 2026 Vv POS. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
