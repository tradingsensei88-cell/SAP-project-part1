import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ArrowRight, Sparkles, Zap, Trophy, Play } from 'lucide-react';

export function LandingPage() {
  return (
    <div className="min-h-screen">
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">
        <div className="absolute inset-0 bg-gradient-radial from-primary/10 via-transparent to-transparent" />
        <div className="absolute top-20 right-20 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-20 left-20 w-96 h-96 bg-secondary/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />
        
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-20 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-5xl md:text-7xl font-bold tracking-tighter leading-none mb-6" data-testid="hero-title">
              Learn Without
              <br />
              <span className="bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
                Boundaries
              </span>
            </h1>
            
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8" data-testid="hero-description">
              Experience the future of online education with AI-powered learning assistance,
              premium courses, and a platform designed for success.
            </p>
            
            <div className="flex gap-4 justify-center">
              <Link to="/courses" data-testid="explore-courses-button">
                <Button size="lg" className="rounded-full bg-primary hover:bg-primary/90 glow-primary px-8">
                  Explore Courses <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
              <Link to="/pricing" data-testid="view-pricing-button">
                <Button size="lg" variant="outline" className="rounded-full border-primary/50 hover:bg-primary/10">
                  View Pricing
                </Button>
              </Link>
            </div>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mt-16"
          >
            <img
              src="https://images.unsplash.com/photo-1746796451196-5225bdcf3955"
              alt="Hero"
              className="rounded-2xl glass-heavy mx-auto max-w-4xl w-full glow-primary"
            />
          </motion.div>
        </div>
      </section>

      <section className="py-20 px-6 relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">Why Choose Orbital?</h2>
            <p className="text-muted-foreground text-lg">Premium features designed for modern learners</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              viewport={{ once: true }}
            >
              <Card className="p-8 glass hover:-translate-y-1 hover:border-primary/30 transition-all group">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Sparkles className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-2xl font-semibold mb-4">AI-Powered Assistant</h3>
                <p className="text-muted-foreground">
                  Get instant answers about video content with our intelligent AI that understands context and provides timestamps.
                </p>
              </Card>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              viewport={{ once: true }}
            >
              <Card className="p-8 glass hover:-translate-y-1 hover:border-primary/30 transition-all group">
                <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Zap className="w-6 h-6 text-secondary" />
                </div>
                <h3 className="text-2xl font-semibold mb-4">Premium Courses</h3>
                <p className="text-muted-foreground">
                  Access world-class courses from expert instructors across technology, business, and creative fields.
                </p>
              </Card>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              viewport={{ once: true }}
            >
              <Card className="p-8 glass hover:-translate-y-1 hover:border-primary/30 transition-all group">
                <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Trophy className="w-6 h-6 text-accent" />
                </div>
                <h3 className="text-2xl font-semibold mb-4">Track Progress</h3>
                <p className="text-muted-foreground">
                  Monitor your learning journey with detailed analytics, completion tracking, and achievement badges.
                </p>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="glass-heavy rounded-3xl p-12 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-secondary/20 blur-3xl" />
            <div className="relative z-10">
              <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-6">Ready to Start Learning?</h2>
              <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
                Join thousands of students already transforming their skills with Orbital
              </p>
              <Link to="/courses" data-testid="cta-get-started">
                <Button size="lg" className="rounded-full bg-primary hover:bg-primary/90 glow-primary px-12">
                  Get Started <Play className="ml-2 w-5 h-5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="py-12 px-6 border-t border-white/10">
        <div className="max-w-7xl mx-auto text-center text-muted-foreground">
          <p>© 2026 Orbital Learning Platform. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
