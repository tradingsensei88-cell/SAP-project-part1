import React, { useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Check, Zap, Infinity } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function PricingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(null);

  const packages = [
    {
      id: 'free',
      name: 'Free',
      price: '$0',
      credits: 30,
      icon: Check,
      features: ['30 AI Credits', 'Access to All Courses', 'Progress Tracking', 'Community Support'],
      color: 'from-gray-500 to-gray-600'
    },
    {
      id: 'basic',
      name: 'Basic',
      price: '$0.22',
      credits: 50,
      icon: Zap,
      features: ['50 AI Credits', 'Access to All Courses', 'Progress Tracking', 'Priority Support', 'Download Resources'],
      color: 'from-primary to-secondary',
      recommended: true
    },
    {
      id: 'unlimited',
      name: 'Unlimited',
      price: '$0.55',
      credits: 'Unlimited',
      icon: Infinity,
      features: ['Unlimited AI Credits', 'Access to All Courses', 'Progress Tracking', '24/7 Premium Support', 'Download Resources', 'Early Access to New Features'],
      color: 'from-accent to-primary'
    }
  ];

  const handlePurchase = async (packageType) => {
    if (!user) {
      navigate('/login');
      return;
    }

    setLoading(packageType);
    try {
      const response = await axios.post(
        `${API}/payments/checkout`,
        { package_type: packageType },
        { withCredentials: true }
      );
      toast.success('Purchase successful! Credits added to your account.');
      window.location.href = user.role === 'instructor' || user.role === 'admin' ? '/instructor/dashboard' : '/student/dashboard';
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Purchase failed');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen pt-32 px-6 pb-20">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6" data-testid="pricing-page-title">
            Choose Your Plan
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Select the perfect package for your learning journey. All plans include access to our entire course library.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {packages.map((pkg, index) => (
            <motion.div
              key={pkg.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              data-testid={`pricing-card-${pkg.id}`}
            >
              <Card
                className={`glass-heavy p-8 relative overflow-hidden hover:-translate-y-2 transition-all ${
                  pkg.recommended ? 'border-primary glow-primary' : ''
                }`}
              >
                {pkg.recommended && (
                  <div className="absolute top-0 right-0 bg-gradient-to-r from-primary to-secondary px-4 py-1 text-xs font-medium rounded-bl-lg">
                    RECOMMENDED
                  </div>
                )}
                
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${pkg.color} flex items-center justify-center mb-6`}>
                  <pkg.icon className="w-8 h-8 text-white" />
                </div>
                
                <h3 className="text-2xl font-bold mb-2" data-testid={`package-name-${pkg.id}`}>{pkg.name}</h3>
                <div className="flex items-baseline gap-1 mb-6">
                  <span className="text-5xl font-bold" data-testid={`package-price-${pkg.id}`}>{pkg.price}</span>
                  <span className="text-muted-foreground">/ one-time</span>
                </div>
                
                <div className="space-y-4 mb-8">
                  {pkg.features.map((feature, i) => (
                    <div key={i} className="flex items-start gap-3" data-testid={`feature-${pkg.id}-${i}`}>
                      <Check className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                      <span className="text-sm">{feature}</span>
                    </div>
                  ))}
                </div>
                
                <Button
                  onClick={() => handlePurchase(pkg.id)}
                  disabled={loading === pkg.id}
                  className={`w-full rounded-full ${
                    pkg.recommended
                      ? 'bg-primary hover:bg-primary/90 glow-primary'
                      : 'bg-white/10 hover:bg-white/20'
                  }`}
                  data-testid={`purchase-button-${pkg.id}`}
                >
                  {loading === pkg.id ? 'Processing...' : pkg.id === 'free' ? 'Get Started' : 'Purchase Now'}
                </Button>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
