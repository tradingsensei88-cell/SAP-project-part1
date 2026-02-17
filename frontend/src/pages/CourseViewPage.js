import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams } from 'react-router-dom';
import ReactPlayer from 'react-player';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Bot, Send, Coins, Play, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function CourseViewPage() {
  const { courseId } = useParams();
  const { user } = useAuth();
  const [course, setCourse] = useState(null);
  const [modules, setModules] = useState([]);
  const [currentVideo, setCurrentVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAI, setShowAI] = useState(false);
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiAnswer, setAiAnswer] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    fetchCourse();
    fetchModules();
  }, [courseId]);

  const fetchCourse = async () => {
    try {
      const response = await axios.get(`${API}/courses/${courseId}`);
      setCourse(response.data);
    } catch (error) {
      toast.error('Failed to load course');
    }
  };

  const fetchModules = async () => {
    try {
      const response = await axios.get(`${API}/courses/${courseId}/modules`);
      const modulesData = response.data;
      
      const modulesWithVideos = await Promise.all(
        modulesData.map(async (module) => {
          const videosResponse = await axios.get(`${API}/modules/${module.module_id}/videos`);
          return { ...module, videos: videosResponse.data };
        })
      );
      
      setModules(modulesWithVideos);
      
      if (modulesWithVideos.length > 0 && modulesWithVideos[0].videos.length > 0) {
        setCurrentVideo(modulesWithVideos[0].videos[0]);
      }
    } catch (error) {
      toast.error('Failed to load course content');
    } finally {
      setLoading(false);
    }
  };

  const handleAskAI = async () => {
    if (!aiQuestion.trim()) {
      toast.error('Please enter a question');
      return;
    }

    if (!currentVideo) {
      toast.error('Please select a video first');
      return;
    }

    if (user.credits < 10) {
      toast.error('Insufficient credits. Please purchase more credits.');
      setShowAI(false);
      return;
    }

    setAiLoading(true);
    try {
      const response = await axios.post(
        `${API}/ai/ask`,
        { video_id: currentVideo.video_id, question: aiQuestion },
        { withCredentials: true }
      );
      setAiAnswer(response.data.answer);
      toast.success(`Answer received! Credits remaining: ${response.data.credits_remaining}`);
      setAiQuestion('');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to get answer');
    } finally {
      setAiLoading(false);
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
    <div className="min-h-screen pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-6">
        <div className="mb-6">
          <h1 className="text-4xl font-bold tracking-tight mb-2" data-testid="course-view-title">
            {course?.title}
          </h1>
          <p className="text-muted-foreground">by {course?.instructor_name}</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="glass overflow-hidden" data-testid="video-player-container">
              {currentVideo?.video_url ? (
                <ReactPlayer
                  url={currentVideo.video_url}
                  controls
                  width="100%"
                  height="500px"
                  className="react-player"
                />
              ) : (
                <div className="h-[500px] flex items-center justify-center bg-background/50">
                  <p className="text-muted-foreground">No video selected</p>
                </div>
              )}
            </Card>

            {currentVideo && (
              <Card className="glass p-6">
                <h2 className="text-2xl font-semibold mb-2" data-testid="current-video-title">
                  {currentVideo.title}
                </h2>
                <p className="text-sm text-muted-foreground mb-4">{currentVideo.duration}</p>
                
                <Button className="rounded-full" data-testid="mark-complete-button">
                  <CheckCircle2 className="mr-2 w-5 h-5" />
                  Mark as Complete
                </Button>
              </Card>
            )}
          </div>

          <div className="space-y-6">
            <Card className="glass p-6" data-testid="course-modules">
              <h3 className="text-xl font-semibold mb-4">Course Content</h3>
              
              {modules.length === 0 ? (
                <p className="text-muted-foreground text-sm">No content available yet</p>
              ) : (
                <Accordion type="single" collapsible className="w-full">
                  {modules.map((module) => (
                    <AccordionItem key={module.module_id} value={module.module_id} data-testid={`module-${module.module_id}`}>
                      <AccordionTrigger className="text-left">
                        <span className="font-medium">{module.title}</span>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="space-y-2 pt-2">
                          {module.videos.map((video) => (
                            <button
                              key={video.video_id}
                              onClick={() => setCurrentVideo(video)}
                              className={`w-full text-left p-3 rounded-lg transition-colors ${
                                currentVideo?.video_id === video.video_id
                                  ? 'bg-primary/20 border border-primary/50'
                                  : 'hover:bg-white/5'
                              }`}
                              data-testid={`video-${video.video_id}`}
                            >
                              <div className="flex items-center gap-2">
                                <Play className="w-4 h-4" />
                                <div className="flex-1">
                                  <p className="text-sm font-medium">{video.title}</p>
                                  <p className="text-xs text-muted-foreground">{video.duration}</p>
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              )}
            </Card>
          </div>
        </div>

        <Dialog open={showAI} onOpenChange={setShowAI}>
          <DialogTrigger asChild>
            <Button
              size="lg"
              className="fixed bottom-8 right-8 rounded-full bg-gradient-to-r from-primary to-secondary glow-primary shadow-2xl"
              data-testid="ai-assistant-button"
            >
              <Bot className="w-6 h-6" />
            </Button>
          </DialogTrigger>
          <DialogContent className="glass-heavy max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Bot className="w-6 h-6 text-primary" />
                AI Video Assistant
              </DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4 mt-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Coins className="w-4 h-4" />
                <span>Cost: 10 credits per question | Your credits: {user?.credits}</span>
              </div>
              
              {aiAnswer && (
                <Card className="glass p-4">
                  <p className="text-sm font-medium mb-2">Answer:</p>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap" data-testid="ai-answer">
                    {aiAnswer}
                  </p>
                </Card>
              )}
              
              <div className="flex gap-2">
                <Input
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                  placeholder="Ask a question about this video..."
                  onKeyPress={(e) => e.key === 'Enter' && handleAskAI()}
                  disabled={aiLoading}
                  data-testid="ai-question-input"
                />
                <Button
                  onClick={handleAskAI}
                  disabled={aiLoading}
                  className="rounded-full"
                  data-testid="ai-submit-button"
                >
                  {aiLoading ? 'Thinking...' : <Send className="w-5 h-5" />}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
