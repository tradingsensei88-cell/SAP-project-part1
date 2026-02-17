import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LogIn } from 'lucide-react';

export function LoginPage() {
  const handleLogin = () => {
    const redirectUrl = window.location.origin + '/dashboard';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 pt-20">
      <div className="absolute inset-0 bg-gradient-radial from-primary/10 via-transparent to-transparent" />
      <div className="absolute top-20 right-20 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-float" />
      
      <Card className="glass-heavy p-12 max-w-md w-full relative z-10" data-testid="login-card">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold tracking-tight mb-3">Welcome Back</h1>
          <p className="text-muted-foreground">Sign in to continue your learning journey</p>
        </div>
        
        <Button
          onClick={handleLogin}
          size="lg"
          className="w-full rounded-full bg-primary hover:bg-primary/90 glow-primary"
          data-testid="google-login-button"
        >
          <LogIn className="mr-2 w-5 h-5" />
          Sign in with Google
        </Button>
        
        <p className="text-xs text-center text-muted-foreground mt-6">
          New users automatically get 30 free credits
        </p>
      </Card>
    </div>
  );
}
