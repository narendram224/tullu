/* eslint-disable react-hooks/static-components */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import * as z from 'zod';
import { 
  Mail, 
  Lock, 
  Phone, 
  ArrowRight, 
  MessageCircle,
  Chrome,
  Github,
  Apple,
  User,
  Loader2,
  GitBranchPlus,
  GoalIcon
} from 'lucide-react';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { authAPI } from '@/service/auth.service';
import { useAuthStore } from '@/store/authStore';

// Form validation schemas
const loginSchema = z.object({
  email: z.email('Please enter a valid email address'),
  password: z.string().min(5, 'Password must be at least 5 characters')
});

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.email('Please enter a valid email address'),
  password: z.string().min(5, 'Password must be at least 5 characters'),
  phone: z.string().min(10, 'Please enter a valid phone number')
});

type LoginFormValues = z.infer<typeof loginSchema>;
type RegisterFormValues = z.infer<typeof registerSchema>;

export default function LoginPage() {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const {verifyAuth} = useAuthStore();

  const navigate = useNavigate();
   const {mutateAsync: login,isPending: isLoading} = useMutation({
    mutationFn: authAPI.login,
    onSuccess: () => {
      verifyAuth();
      navigate('/');
    },
    onError: (error) => {
      toast.error(`[Error] ${error.message}`);
    }
   })
   const {mutateAsync: register,isPending: registerLoading} = useMutation({
    mutationFn: authAPI.register,
    onSuccess: () => {
      verifyAuth();
      navigate('/');
    },
    onError: (error) => {
      toast.error(`[Error] ${error.message}`);
    }
   })

  // Initialize forms
  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: ''
    }
  });

  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      phone: ''
    }
  });

  // Form submission handlers
  const onLogin = async (data: LoginFormValues) => {
    try {
      await login(data);
      toast.success('Login successful!', { description: 'Welcome back!' });
      navigate('/');
    } catch (err) {
      console.log(err);
      toast.error('Login failed', { description:  'Please check your credentials' });
    }
  };

  const onRegister = async (data: RegisterFormValues) => {
    try {
      await register(data);
      toast.success('Registration successful!', { description: 'Please login with your credentials' });
      setActiveTab('login');
    } catch (err) {
      console.log(err);
      toast.error('Registration failed', { description:  'Please try again' });
    }
  };

  const handleSocialLogin = async (provider: 'google' | 'github' | 'apple') => {
    try {
      authAPI.socialLogin(provider );
      toast.success('Social login successful!', { description: `Logged in with ${provider}` });
    } catch (err) {
      console.log(err);
      toast.error('Social login failed', { description: 'Please try again' });
    }
  };

  // Social login buttons component
  const SocialLoginButtons = () => (
    <div className="grid grid-cols-3 gap-3 mt-6">
      <Button 
        variant="outline" 
        type="button" 
        disabled={isLoading}
        onClick={() => handleSocialLogin('google')}
        className="flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <GoalIcon className="h-4 w-4" />
        )}
        <span className="sr-only">Google</span>
      </Button>
      <Button 
        variant="outline" 
        type="button" 
        disabled={isLoading}
        onClick={() => handleSocialLogin('github')}
        className="flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <GitBranchPlus className="h-4 w-4" />
        )}
        <span className="sr-only">GitHub</span>
      </Button>
      <Button 
        variant="outline" 
        type="button" 
        disabled={isLoading}
        onClick={() => handleSocialLogin('apple')}
        className="flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Apple className="h-4 w-4" />
        )}
        <span className="sr-only">Apple</span>
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-wa-green to-wa-greenLight p-4">
      <div className="w-full max-w-md space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-full shadow-lg mb-4">
            <MessageCircle className="h-10 w-10 text-wa-green" />
          </div>
          <h1 className="text-3xl font-bold text-white">WhatsApp Clone</h1>
          <p className="text-white/90 mt-2">Connect with friends and family</p>
        </div>

        {/* Login/Register Card */}
        <Card className="backdrop-blur-sm bg-white/95 shadow-2xl">
          <Tabs 
            value={activeTab} 
            onValueChange={(value) => {
              setActiveTab(value as 'login' | 'register');
            }}
            className="w-full"
            defaultValue="login"
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="register">Register</TabsTrigger>
            </TabsList>

            {/* Login Tab */}
            <TabsContent value="login">
              <Card>
                <CardHeader>
                  <CardTitle>Welcome back</CardTitle>
                  <CardDescription>Enter your credentials to sign in</CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...loginForm}>
                    <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                      <FormField
                        control={loginForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                  placeholder="Enter your email"
                                  className="pl-10"
                                  {...field}
                                />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={loginForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <div className="flex items-center justify-between">
                              <FormLabel>Password</FormLabel>
                              <button
                                type="button"
                                className="text-sm font-medium text-wa-green hover:underline"
                                onClick={() => {}}
                              >
                                Forgot password?
                              </button>
                            </div>
                            <FormControl>
                              <div className="relative">
                                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                  type="password"
                                  placeholder="Enter your password"
                                  className="pl-10"
                                  {...field}
                                />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button type="submit" className="w-full" disabled={isLoading}>
                        {isLoading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Signing in...
                          </>
                        ) : (
                          <>
                            Sign In
                            <ArrowRight className="ml-2 h-4 w-4" />
                          </>
                        )}
                      </Button>
                    </form>
                  </Form>
                  
                  <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-background px-2 text-muted-foreground">
                        Or continue with
                      </span>
                    </div>
                  </div>
                  
                  <SocialLoginButtons />
                  
                </CardContent>
                <CardFooter className="flex justify-center">
                  <p className="text-center text-sm text-muted-foreground">
                    Don't have an account?{' '}
                    <button
                      type="button"
                      className="font-medium text-wa-green hover:underline"
                      onClick={() => setActiveTab('register')}
                    >
                      Sign up
                    </button>
                  </p>
                </CardFooter>
              </Card>
            </TabsContent>

            {/* Register Tab */}
            <TabsContent value="register">
              <Card>
                <CardHeader>
                  <CardTitle>Create an account</CardTitle>
                  <CardDescription>Enter your details to get started</CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...registerForm}>
                    <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-4">
                      <FormField
                        control={registerForm.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Full Name</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                  placeholder="Enter your full name"
                                  className="pl-10"
                                  {...field}
                                />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={registerForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                  type="email"
                                  placeholder="Enter your email"
                                  className="pl-10"
                                  {...field}
                                />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={registerForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Password</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                  type="password"
                                  placeholder="Create a password"
                                  className="pl-10"
                                  {...field}
                                />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={registerForm.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone Number</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                  type="tel"
                                  placeholder="Enter your phone number"
                                  className="pl-10"
                                  {...field}
                                />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <Button type="submit" className="w-full" disabled={isLoading}>
                        {isLoading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Creating account...
                          </>
                        ) : (
                          'Create Account'
                        )}
                      </Button>
                    </form>
                  </Form>
                  
                  <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-background px-2 text-muted-foreground">
                        Or sign up with
                      </span>
                    </div>
                  </div>
                  
                  // eslint-disable-next-line react-hooks/static-components
                  <SocialLoginButtons />
                  
                </CardContent>
                <CardFooter className="flex justify-center">
                  <p className="text-center text-sm text-muted-foreground">
                    Already have an account?{' '}
                    <button
                      type="button"
                      className="font-medium text-wa-green hover:underline"
                      onClick={() => setActiveTab('login')}
                    >
                      Sign in
                    </button>
                  </p>
                </CardFooter>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Features */}
          <div className="text-center text-white/90 text-sm">
            <p>End-to-end encrypted messaging • Voice & Video calls</p>
            <p>Group chats • File sharing • Status updates</p>
          </div>
        </Card>
      </div>
    </div>
  );
}