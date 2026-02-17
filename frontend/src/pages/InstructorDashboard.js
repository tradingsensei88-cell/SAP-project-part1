import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { BookOpen, Users, Plus, Edit, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function InstructorDashboard() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newCourse, setNewCourse] = useState({ title: '', description: '', thumbnail: '' });

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await axios.get(`${API}/instructor/dashboard`, { withCredentials: true });
      setDashboard(response.data);
    } catch (error) {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCourse = async () => {
    if (!newCourse.title || !newCourse.description) {
      toast.error('Please fill all required fields');
      return;
    }

    try {
      await axios.post(`${API}/instructor/courses`, newCourse, { withCredentials: true });
      toast.success('Course created successfully!');
      setShowCreateDialog(false);
      setNewCourse({ title: '', description: '', thumbnail: '' });
      fetchDashboard();
    } catch (error) {
      toast.error('Failed to create course');
    }
  };

  const handlePublishCourse = async (courseId, currentStatus) => {
    const newStatus = currentStatus === 'published' ? 'draft' : 'published';
    try {
      await axios.patch(
        `${API}/instructor/courses/${courseId}/status`,
        { status: newStatus },
        { withCredentials: true }
      );
      toast.success(`Course ${newStatus === 'published' ? 'published' : 'unpublished'}!`);
      fetchDashboard();
    } catch (error) {
      toast.error('Failed to update course status');
    }
  };

  const handleDeleteCourse = async (courseId) => {
    if (!window.confirm('Are you sure you want to delete this course?')) return;

    try {
      await axios.delete(`${API}/instructor/courses/${courseId}`, { withCredentials: true });
      toast.success('Course deleted successfully');
      fetchDashboard();
    } catch (error) {
      toast.error('Failed to delete course');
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
        <div className="mb-12 flex items-center justify-between">
          <div>
            <h1 className="text-5xl font-bold tracking-tight mb-4" data-testid="instructor-dashboard-title">
              Instructor Dashboard
            </h1>
            <p className="text-lg text-muted-foreground">Manage your courses and track performance</p>
          </div>
          
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button className="rounded-full bg-primary hover:bg-primary/90 glow-primary" data-testid="create-course-button">
                <Plus className="mr-2 w-5 h-5" /> Create Course
              </Button>
            </DialogTrigger>
            <DialogContent className="glass-heavy max-w-lg">
              <DialogHeader>
                <DialogTitle>Create New Course</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label htmlFor="title">Course Title *</Label>
                  <Input
                    id="title"
                    value={newCourse.title}
                    onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
                    placeholder="Introduction to Web Development"
                    className="mt-2"
                    data-testid="course-title-input"
                  />
                </div>
                <div>
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    value={newCourse.description}
                    onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })}
                    placeholder="Describe your course..."
                    rows={4}
                    className="mt-2"
                    data-testid="course-description-input"
                  />
                </div>
                <div>
                  <Label htmlFor="thumbnail">Thumbnail URL</Label>
                  <Input
                    id="thumbnail"
                    value={newCourse.thumbnail}
                    onChange={(e) => setNewCourse({ ...newCourse, thumbnail: e.target.value })}
                    placeholder="https://example.com/image.jpg"
                    className="mt-2"
                    data-testid="course-thumbnail-input"
                  />
                </div>
                <Button onClick={handleCreateCourse} className="w-full" data-testid="submit-course-button">
                  Create Course
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <Card className="glass p-6" data-testid="total-courses-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-2">Total Courses</p>
                <p className="text-3xl font-bold">{dashboard?.total_courses || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-primary" />
              </div>
            </div>
          </Card>

          <Card className="glass p-6" data-testid="total-students-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-2">Total Students</p>
                <p className="text-3xl font-bold">{dashboard?.total_students || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center">
                <Users className="w-6 h-6 text-secondary" />
              </div>
            </div>
          </Card>

          <Card className="glass p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-2">Published</p>
                <p className="text-3xl font-bold">
                  {dashboard?.courses?.filter(c => c.status === 'published').length || 0}
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center">
                <Edit className="w-6 h-6 text-accent" />
              </div>
            </div>
          </Card>
        </div>

        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-6">My Courses</h2>
          
          {!dashboard?.courses || dashboard.courses.length === 0 ? (
            <Card className="glass p-12 text-center">
              <p className="text-muted-foreground mb-6">You haven't created any courses yet</p>
              <Button
                onClick={() => setShowCreateDialog(true)}
                className="rounded-full bg-primary hover:bg-primary/90"
                data-testid="create-first-course-button"
              >
                Create Your First Course
              </Button>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {dashboard.courses.map((course, index) => (
                <motion.div
                  key={course.course_id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  data-testid={`course-item-${course.course_id}`}
                >
                  <Card className="glass p-6 hover:border-primary/30 transition-all">
                    <div className="flex gap-4">
                      <img
                        src={course.thumbnail || 'https://images.unsplash.com/photo-1675627451054-99b6c760b6d2'}
                        alt={course.title}
                        className="w-24 h-24 rounded-lg object-cover"
                      />
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="text-xl font-semibold">{course.title}</h3>
                          <span
                            className={`px-2 py-1 rounded-full text-xs ${
                              course.status === 'published'
                                ? 'bg-green-500/20 text-green-400'
                                : 'bg-yellow-500/20 text-yellow-400'
                            }`}
                            data-testid={`course-status-${course.course_id}`}
                          >
                            {course.status}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                          {course.description}
                        </p>
                        
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                          <Users className="w-4 h-4" />
                          <span>{course.students_count} students</span>
                        </div>
                        
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant={course.status === 'published' ? 'outline' : 'default'}
                            onClick={() => handlePublishCourse(course.course_id, course.status)}
                            data-testid={`publish-button-${course.course_id}`}
                          >
                            {course.status === 'published' ? 'Unpublish' : 'Publish'}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteCourse(course.course_id)}
                            data-testid={`delete-button-${course.course_id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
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
