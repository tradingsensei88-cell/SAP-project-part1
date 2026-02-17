import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/contexts/AuthContext';
import { BookOpen, Coins, TrendingUp, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function StudentDashboard() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await axios.get(`${API}/student/dashboard`, { withCredentials: true });
      setDashboard(response.data);
    } catch (error) {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-32 px-6">
        <div className="max-w-7xl mx-auto">
          <Card className="h-96 animate-pulse glass" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-32 px-6 pb-20">
      <div className="max-w-7xl mx-auto">
        <div className="mb-12">
          <h1 className="text-5xl font-bold tracking-tight mb-4" data-testid="dashboard-title">
            Welcome back, {user?.name?.split(' ')[0]}!
          </h1>
          <p className="text-lg text-muted-foreground">Continue your learning journey</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <Card className="glass p-6" data-testid="credits-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-2">Available Credits</p>
                <p className="text-3xl font-bold">{dashboard?.credits || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Coins className="w-6 h-6 text-primary" />
              </div>
            </div>
            <Link to="/pricing">
              <Button size="sm" variant="ghost" className="mt-4 w-full" data-testid="buy-credits-button">
                Buy More Credits <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
          </Card>

          <Card className="glass p-6" data-testid="courses-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-2">Enrolled Courses</p>
                <p className="text-3xl font-bold">{dashboard?.enrollments_count || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-secondary" />
              </div>
            </div>
          </Card>

          <Card className="glass p-6" data-testid="progress-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-2">Avg Progress</p>
                <p className="text-3xl font-bold">
                  {dashboard?.enrolled_courses?.length > 0
                    ? Math.round(
                        dashboard.enrolled_courses.reduce((acc, c) => acc + c.progress, 0) /
                          dashboard.enrolled_courses.length
                      )
                    : 0}%
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-accent" />
              </div>
            </div>
          </Card>
        </div>

        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-6">My Courses</h2>
          
          {!dashboard?.enrolled_courses || dashboard.enrolled_courses.length === 0 ? (
            <Card className="glass p-12 text-center">
              <p className="text-muted-foreground mb-6">You haven't enrolled in any courses yet</p>
              <Link to="/courses">
                <Button className="rounded-full bg-primary hover:bg-primary/90" data-testid="browse-courses-button">
                  Browse Courses
                </Button>
              </Link>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {dashboard.enrolled_courses.map((course, index) => (
                <motion.div
                  key={course.course_id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  data-testid={`enrolled-course-${course.course_id}`}
                >
                  <Card className="glass p-6 hover:border-primary/30 transition-all">
                    <div className="flex gap-4">
                      <img
                        src={course.thumbnail || 'https://images.unsplash.com/photo-1675627451054-99b6c760b6d2'}
                        alt={course.title}
                        className="w-24 h-24 rounded-lg object-cover"
                      />
                      <div className="flex-1">
                        <h3 className="text-xl font-semibold mb-2">{course.title}</h3>
                        <p className="text-sm text-muted-foreground mb-4">by {course.instructor_name}</p>
                        
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Progress</span>
                            <span className="font-medium">{course.progress}%</span>
                          </div>
                          <Progress value={course.progress} className="h-2" />
                        </div>
                        
                        <Link to={`/course/${course.course_id}`}>
                          <Button size="sm" className="mt-4 rounded-full" data-testid={`continue-course-${course.course_id}`}>
                            Continue Learning
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
