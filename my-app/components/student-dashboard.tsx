"use client";
import { useState, useEffect, useMemo, memo } from "react"
import { useAuth } from "@/lib/auth-context"
import { api, apiClient } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  BookOpen,
  Users,
  FileText,
  BarChart3,
  Clock,
  CheckCircle,
  AlertCircle,
  Plus,
  Edit,
  Send,
  Loader2,
  Settings,
  Download,
  Eye,
  Calendar,
  GraduationCap,
  TrendingUp,
  Bell,
  User,
  MessageSquare,
  Library,
} from "lucide-react"
import { LeaveManagement } from "./leave-management"
import { TimetableManagement } from "./timetable-management"
import { FeesManagement } from "./fees-management"
import { FeeDetailsModal } from "./fee-details-modal"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

// --- TypeScript Interfaces for API Data ---
interface SchoolClass {
  id: number
  name: string
  students: any[] // The backend SchoolClass model doesn't have a direct students field, so this might be empty
}

interface StudentFromAPI {
  user: {
    id: number
    first_name: string
    last_name: string
  }
  school_class: string
}

interface StudentStats {
  attendanceRate: number
  currentGPA: number
  completedAssignments: number
  totalAssignments: number
  upcomingDeadlines: number
  currentGrade: string
}

export const StudentDashboard = memo(function StudentDashboard() {
  const { user: currentUser } = useAuth()
  const { toast } = useToast()
  const [activeTab, setActiveTab] = useState("notifications")


  const handleViewClassDetails = async (classId: number) => {
    try {
      const response = await api.classes.details(classId)
      if (response.success) {
        const data = response.data as any
        toast({
          title: "Class Details",
          description: `Class has ${data.total_students} students taught by ${data.teacher?.first_name || 'Unknown'}`,
        })
      } else {
        throw new Error(response.message)
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load class details.",
      })
    }
  }

  const handleViewStudentDetails = async (studentId: number) => {
    try {
      const response = await api.students.details(studentId)
      if (response.success) {
        const data = response.data as any
        const student = data.student
        toast({
          title: "Student Details",
          description: `${student.user.first_name} ${student.user.last_name} - Attendance: ${data.attendance_rate}%`,
        })
      } else {
        throw new Error(response.message)
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load student details.",
      })
    }
  }

  // Messaging Functions
  const handleSendMessage = async () => {
    if (!newMessage.recipient || !newMessage.subject || !newMessage.content) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Please fill in all required fields.",
      })
      return
    }

    setIsSendingMessage(true)
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))

      const messageData = {
        id: Date.now(),
        sender: currentUser?.first_name + " " + currentUser?.last_name,
        recipient: newMessage.recipient,
        subject: newMessage.subject,
        content: newMessage.content,
        timestamp: new Date().toISOString(),
        read: false
      }

      setMessages(prev => [messageData, ...prev])
      setNewMessage({ recipient: "", subject: "", content: "" })
      setShowNewMessageDialog(false)

      toast({
        title: "Message Sent Successfully",
        description: "Your message has been sent to the recipient.",
      })
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to Send Message",
        description: error.message || "Please try again.",
      })
    } finally {
      setIsSendingMessage(false)
    }
  }

  // Assignment Functions
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    const validFiles: File[] = []
    const maxSize = 10 * 1024 * 1024 // 10MB

    for (const file of files) {
      if (!['image/jpeg', 'image/jpg', 'application/pdf'].includes(file.type)) {
        toast({
          variant: "destructive",
          title: "Invalid File Type",
          description: `${file.name} is not a valid file type. Only JPG and PDF files are allowed.`,
        })
        continue
      }

      if (file.size > maxSize) {
        toast({
          variant: "destructive",
          title: "File Too Large",
          description: `${file.name} exceeds the 10MB size limit.`,
        })
        continue
      }

      validFiles.push(file)
    }

    setUploadedFiles(prev => [...prev, ...validFiles])
  }

  const handleSubmitAssignment = async () => {
    if (uploadedFiles.length === 0) {
      toast({
        variant: "destructive",
        title: "No Files Selected",
        description: "Please select at least one file to submit.",
      })
      return
    }

    setIsUploading(true)
    setUploadProgress(0)

    try {
      // Simulate upload progress
      for (let i = 0; i <= 100; i += 10) {
        setUploadProgress(i)
        await new Promise(resolve => setTimeout(resolve, 200))
      }

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 500))

      toast({
        title: "Assignment Submitted Successfully",
        description: `Submitted ${uploadedFiles.length} file(s) for ${selectedAssignment?.title}.`,
      })

      setUploadedFiles([])
      setSelectedAssignment(null)
      setShowSubmitConfirmation(false)
      setUploadProgress(0)
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Submission Failed",
        description: error.message || "Please try again.",
      })
    } finally {
      setIsUploading(false)
    }
  }

  // Export Functions
  const handleExportTimetable = () => {
    // Simulate export
    toast({
      title: "Timetable Exported",
      description: "Your timetable has been downloaded as a PDF.",
    })
  }

  const handleExportGrades = () => {
    // Simulate export
    toast({
      title: "Grades Report Exported",
      description: "Your grades report has been downloaded as a PDF.",
    })
  }

  // --- State for Live API Data ---
  const [stats, setStats] = useState<StudentStats | null>(null)
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [students, setStudents] = useState<StudentFromAPI[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Messaging System State
  const [messages, setMessages] = useState<any[]>([])
  const [messageSearchTerm, setMessageSearchTerm] = useState("")
  const [selectedMessage, setSelectedMessage] = useState<any | null>(null)
  const [showNewMessageDialog, setShowNewMessageDialog] = useState(false)
  const [newMessage, setNewMessage] = useState({ recipient: "", subject: "", content: "" })
  const [isSendingMessage, setIsSendingMessage] = useState(false)

  // Assignment Submission State
  const [assignments, setAssignments] = useState<any[]>([])
  const [selectedAssignment, setSelectedAssignment] = useState<any | null>(null)
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([])
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isUploading, setIsUploading] = useState(false)
  const [showSubmitConfirmation, setShowSubmitConfirmation] = useState(false)

  // Grades and Progress State
  const [grades, setGrades] = useState<any[]>([])
  const [progressData, setProgressData] = useState<any>(null)

  // Fee Details Modal State
  const [showFeeDetailsModal, setShowFeeDetailsModal] = useState(false)

  // Timetable State
  const [timetable, setTimetable] = useState<any[]>([])
  const [timetableView, setTimetableView] = useState<'day' | 'week' | 'month'>('week')

  // Dashboard Content State
  const [recentMessages, setRecentMessages] = useState<any[]>([])
  const [upcomingAssignments, setUpcomingAssignments] = useState<any[]>([])
  const [todayTimetable, setTodayTimetable] = useState<any[]>([])

  // Memoize expensive calculations
  const pendingAssignments = useMemo(() => {
    return (stats?.totalAssignments ?? 0) - (stats?.completedAssignments ?? 0)
  }, [stats?.totalAssignments, stats?.completedAssignments])

  const completionRate = useMemo(() => {
    if (!stats?.totalAssignments) return 0
    return Math.round(((stats.completedAssignments ?? 0) / stats.totalAssignments) * 100)
  }, [stats?.completedAssignments, stats?.totalAssignments])

  useEffect(() => {
    if (!currentUser) {
      setIsLoading(false)
      return
    }

    const fetchStudentData = async () => {
      setIsLoading(true)
      setError(null)
      try {
        // Fetch all required data in parallel for performance
        const [classesRes, studentsRes] = await Promise.all([
          api.classes.list(),
          api.students.list(),
        ])

        if (classesRes.success && Array.isArray(classesRes.data)) {
          setClasses(classesRes.data)
        } else {
          throw new Error(classesRes.message || "Failed to fetch classes.")
        }

        if (studentsRes.success && Array.isArray(studentsRes.data)) {
          setStudents(studentsRes.data)
        } else {
          // It's possible a student has no classmates yet, so don't throw an error, just warn.
          console.warn(studentsRes.message || "Could not fetch students.")
          setStudents([])
        }

        // Set default stats for student
         setStats({
           attendanceRate: 95,
           currentGPA: 3.7,
           completedAssignments: 28,
           totalAssignments: 32,
           upcomingDeadlines: 5,
           currentGrade: "A-"
         })

         // Load sample data for new features
         setMessages([
           {
             id: 1,
             sender: "Mr. Thompson",
             recipient: currentUser?.first_name + " " + currentUser?.last_name,
             subject: "Mathematics Assignment Due",
             content: "Please complete the algebra assignment by Friday.",
             timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
             read: false
           },
           {
             id: 2,
             sender: "Ms. Davis",
             recipient: currentUser?.first_name + " " + currentUser?.last_name,
             subject: "Science Lab Report",
             content: "Great work on your chemistry lab report!",
             timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
             read: true
           }
         ])

         setAssignments([
           {
             id: 1,
             title: "Mathematics Chapter 5 - Algebra",
             subject: "Mathematics",
             dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
             status: "pending",
             description: "Complete exercises 1-20 on page 45"
           },
           {
             id: 2,
             title: "Science Lab Report - Chemical Reactions",
             subject: "Science",
             dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
             status: "pending",
             description: "Write a detailed report on the experiment conducted in class"
           }
         ])

         setGrades([
           { subject: "Mathematics", grade: 95, date: "2024-12-10" },
           { subject: "Science", grade: 88, date: "2024-12-08" },
           { subject: "English", grade: 92, date: "2024-12-05" }
         ])

         setTimetable([
           { day: "Monday", time: "9:00 AM", subject: "Mathematics", teacher: "Mr. Thompson" },
           { day: "Monday", time: "10:00 AM", subject: "English", teacher: "Ms. Wilson" },
           { day: "Tuesday", time: "9:00 AM", subject: "Science", teacher: "Ms. Davis" },
           { day: "Tuesday", time: "10:00 AM", subject: "History", teacher: "Mr. Brown" }
         ])

         // Set dashboard content
         setRecentMessages([
           {
             id: 1,
             sender: "Mr. Thompson",
             subject: "Assignment Reminder",
             timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
           }
         ])

         setUpcomingAssignments([
           {
             id: 1,
             title: "Mathematics Assignment",
             dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()
           }
         ])

         setTodayTimetable([
           { time: "9:00 AM", subject: "Mathematics", teacher: "Mr. Thompson" },
           { time: "10:00 AM", subject: "English", teacher: "Ms. Wilson" }
         ])
      } catch (err: any) {
        setError(err.message || "An unexpected error occurred while loading your dashboard.")
        console.error(err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchStudentData()
  }, [currentUser])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading Your Dashboard...</div>
      </div>
    )
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardContent className="pt-4">
          <div className="flex items-center space-x-2">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <p className="text-sm text-red-800">{error}</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-screen overflow-hidden">
      {/* Left Sidebar for Student Tools */}
      <aside className="w-full lg:w-64 lg:flex-shrink-0 animate-slide-up">
        <Card className="h-full backdrop-blur-sm bg-white/90 dark:bg-slate-800/90 border border-white/60 dark:border-slate-200/20 shadow-xl">
          <CardHeader className="pb-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-slate-800 dark:to-slate-700 rounded-t-lg">
            <CardTitle className="text-lg font-semibold flex items-center gap-3 text-foreground">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg">
                <GraduationCap className="h-5 w-5 text-white" />
              </div>
              Student Tools
            </CardTitle>
            <CardDescription className="text-sm font-medium">
              Academic Management
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-2">
              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                           m-2
                           bg-white/10 dark:bg-white/5
                           hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50
                           dark:hover:from-blue-900/20 dark:hover:to-purple-900/20
                           transition-all duration-300 border-2
                           hover:border-blue-300 dark:hover:border-blue-600
                           font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("dashboard")}
              >
                <BarChart3 className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium">Dashboard</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                           m-2
                           bg-white/10 dark:bg-white/5
                           hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50
                           dark:hover:from-purple-900/20 dark:hover:to-pink-900/20
                           transition-all duration-300 border-2
                           hover:border-purple-300 dark:hover:border-purple-600
                           font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("assignments")}
              >
                <FileText className="h-4 w-4 text-purple-600" />
                <span className="text-sm font-medium">Assignments</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                           m-2
                           bg-white/10 dark:bg-white/5
                           hover:bg-gradient-to-r hover:from-orange-50 hover:to-yellow-50
                           dark:hover:from-orange-900/20 dark:hover:to-yellow-900/20
                           transition-all duration-300 border-2
                           hover:border-orange-300 dark:hover:border-orange-600
                           font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("fees")}
              >
                <BookOpen className="h-4 w-4 text-orange-600" />
                <span className="text-sm font-medium">My Fees</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                           m-2
                           bg-white/10 dark:bg-white/5
                           hover:bg-gradient-to-r hover:from-red-50 hover:to-pink-50
                           dark:hover:from-red-900/20 dark:hover:to-pink-900/20
                           transition-all duration-300 border-2
                           hover:border-red-300 dark:hover:border-red-600
                           font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("leave")}
              >
                <Clock className="h-4 w-4 text-red-600" />
                <span className="text-sm font-medium">Leave</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                           m-2
                           bg-white/10 dark:bg-white/5
                           hover:bg-gradient-to-r hover:from-indigo-50 hover:to-blue-50
                           dark:hover:from-indigo-900/20 dark:hover:to-blue-900/20
                           transition-all duration-300 border-2
                           hover:border-indigo-300 dark:hover:border-indigo-600
                           font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("timetable")}
              >
                <Calendar className="h-4 w-4 text-indigo-600" />
                <span className="text-sm font-medium">Schedule</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                           m-2
                           bg-white/10 dark:bg-white/5
                           hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50
                           dark:hover:from-teal-900/20 dark:hover:to-cyan-900/20
                           transition-all duration-300 border-2
                           hover:border-teal-300 dark:hover:border-teal-600
                           font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("grades")}
              >
                <TrendingUp className="h-4 w-4 text-teal-600" />
                <span className="text-sm font-medium">Grades</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                           m-2
                           bg-white/10 dark:bg-white/5
                           hover:bg-gradient-to-r hover:from-yellow-50 hover:to-orange-50
                           dark:hover:from-yellow-900/20 dark:hover:to-orange-900/20
                           transition-all duration-300 border-2
                           hover:border-yellow-300 dark:hover:border-yellow-600
                           font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("notifications")}
              >
                <Bell className="h-4 w-4 text-yellow-600" />
                <span className="text-sm font-medium">Notifications</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                           m-2
                           bg-white/10 dark:bg-white/5
                           hover:bg-gradient-to-r hover:from-purple-50 hover:to-violet-50
                           dark:hover:from-purple-900/20 dark:hover:to-violet-900/20
                           transition-all duration-300 border-2
                           hover:border-purple-300 dark:hover:border-purple-600
                           font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("profile")}
              >
                <User className="h-4 w-4 text-purple-600" />
                <span className="text-sm font-medium">Profile</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                           m-2
                           bg-white/10 dark:bg-white/5
                           hover:bg-gradient-to-r hover:from-pink-50 hover:to-rose-50
                           dark:hover:from-pink-900/20 dark:hover:to-rose-900/20
                           transition-all duration-300 border-2
                           hover:border-pink-300 dark:hover:border-pink-600
                           font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("messages")}
              >
                <MessageSquare className="h-4 w-4 text-pink-600" />
                <span className="text-sm font-medium">Messages</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                           m-2
                           bg-white/10 dark:bg-white/5
                           hover:bg-gradient-to-r hover:from-emerald-50 hover:to-green-50
                           dark:hover:from-emerald-900/20 dark:hover:to-green-900/20
                           transition-all duration-300 border-2
                           hover:border-emerald-300 dark:hover:border-emerald-600
                           font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("library")}
              >
                <Library className="h-4 w-4 text-emerald-600" />
                <span className="text-sm font-medium">Library</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 space-y-6 overflow-y-auto p-4 lg:p-6">
        {/* Dashboard Header with Refresh */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Student Dashboard</h1>
            <p className="text-muted-foreground">Manage your academic activities and track your progress</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-sm text-muted-foreground">
              Last updated: {new Date().toLocaleTimeString()}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
              className="flex items-center gap-2"
            >
              <Loader2 className="h-4 w-4" />
              Refresh Data
            </Button>
          </div>
        </div>

        {/* Notification Alert Banner */}
        <div className="w-full mb-6">
          <div className="bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-yellow-500 rounded-full">
                  <Bell className="h-4 w-4 text-white" />
                </div>
                <div>
                  <h4 className="font-semibold text-yellow-800 dark:text-yellow-200">You have 3 unread notifications</h4>
                  <p className="text-sm text-yellow-700 dark:text-yellow-300">Check your notifications for important updates</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveTab("notifications")}
                className="border-yellow-300 text-yellow-700 hover:bg-yellow-100 dark:border-yellow-600 dark:text-yellow-300 dark:hover:bg-yellow-900/30"
              >
                View Notifications
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6 animate-slide-up" style={{ animationDelay: '0.6s' }}>

          <TabsContent value="classes" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {classes.map((classItem) => (
                <Card key={classItem.id}>
                  <CardHeader>
                    <CardTitle className="text-lg">{classItem.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Button size="sm" variant="outline" className="w-full px-4 py-2 rounded-lg
    text-black dark:text-white
    hover:text-black dark:hover:text-white
    hover:bg-blue-500 dark:hover:bg-blue-600"
     onClick={() => handleViewClassDetails(classItem.id)}>
                        <FileText className="h-4 w-4 mr-2" /> View Class Details
                      </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="students" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>My Classmates</CardTitle>
                <CardDescription>
                  An overview of all {students.length} students in your class.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {students.map((student) => (
                    <div key={student.user.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-4">
                        <Avatar>
                          <AvatarFallback>
                            {student.user.first_name?.[0]}{student.user.last_name?.[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{student.user.first_name} {student.user.last_name}</p>
                          <p className="text-sm text-muted-foreground">Class {student.school_class}</p>
                        </div>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => handleViewStudentDetails(student.user.id)} className="
    px-4 py-2 rounded-lg
    text-black dark:text-white
    hover:text-black dark:hover:text-white
    hover:bg-blue-500 dark:hover:bg-blue-600
  ">View Details</Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="assignments">
            <div className="space-y-6">
              {/* Assignment Management Header */}
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold">My Assignments</h2>
                  <p className="text-muted-foreground">View, submit, and manage your assignments</p>
                </div>
              </div>

              {/* Assignment Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="border-l-4 border-l-blue-500">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Total Assignments</p>
                        <p className="text-2xl font-bold">{assignments.length}</p>
                      </div>
                      <FileText className="h-8 w-8 text-blue-500" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-green-500">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Completed</p>
                        <p className="text-2xl font-bold">{assignments.filter(a => a.status === 'completed').length}</p>
                      </div>
                      <CheckCircle className="h-8 w-8 text-green-500" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-orange-500">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Pending</p>
                        <p className="text-2xl font-bold">{assignments.filter(a => a.status === 'pending').length}</p>
                      </div>
                      <Clock className="h-8 w-8 text-orange-500" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Assignment List with Submission */}
              <Card>
                <CardHeader>
                  <CardTitle>All Assignments</CardTitle>
                  <CardDescription>View all your assignments and submit completed work</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {assignments.map((assignment) => (
                      <div key={assignment.id} className="p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-500 rounded-lg">
                                <FileText className="h-4 w-4 text-white" />
                              </div>
                              <div>
                                <h4 className="font-semibold">{assignment.title}</h4>
                                <p className="text-sm text-muted-foreground">{assignment.subject} • Due: {new Date(assignment.dueDate).toLocaleDateString()}</p>
                                <p className="text-xs text-muted-foreground mt-1">{assignment.description}</p>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className={`${
                              assignment.status === 'completed'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-orange-100 text-orange-800'
                            }`}>
                              {assignment.status}
                            </Badge>
                            {assignment.status === 'pending' && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedAssignment(assignment)
                                  toast({
                                    title: "Assignment Selected",
                                    description: `Selected "${assignment.title}" for submission.`,
                                  })
                                }}
                              >
                                <Plus className="h-4 w-4 mr-1" />
                                Submit
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Assignment Submission Dialog */}
              {selectedAssignment && (
                <Card className="mt-6">
                  <CardHeader>
                    <CardTitle>Submit Assignment: {selectedAssignment.title}</CardTitle>
                    <CardDescription>Upload your completed work (JPG or PDF files only, max 10MB each)</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="file-upload">Select Files</Label>
                      <Input
                        id="file-upload"
                        type="file"
                        multiple
                        accept=".jpg,.jpeg,.pdf"
                        onChange={handleFileUpload}
                        disabled={isUploading}
                      />
                      <p className="text-xs text-muted-foreground">
                        Supported formats: JPG, PDF • Maximum file size: 10MB per file
                      </p>
                    </div>

                    {uploadedFiles.length > 0 && (
                      <div className="space-y-2">
                        <Label>Selected Files ({uploadedFiles.length})</Label>
                        <div className="space-y-1">
                          {uploadedFiles.map((file, index) => (
                            <div key={index} className="flex items-center justify-between p-2 bg-muted rounded">
                              <span className="text-sm">{file.name}</span>
                              <span className="text-xs text-muted-foreground">
                                {(file.size / 1024 / 1024).toFixed(2)} MB
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {isUploading && (
                      <div className="space-y-2">
                        <Label>Upload Progress</Label>
                        <Progress value={uploadProgress} className="w-full" />
                        <p className="text-xs text-muted-foreground">Uploading... {uploadProgress}%</p>
                      </div>
                    )}

                    <div className="flex gap-2 pt-4">
                      <Button
                        onClick={() => setShowSubmitConfirmation(true)}
                        disabled={uploadedFiles.length === 0 || isUploading}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        {isUploading ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <Send className="h-4 w-4 mr-2" />
                            Submit Assignment
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setSelectedAssignment(null)
                          setUploadedFiles([])
                          setUploadProgress(0)
                        }}
                        disabled={isUploading}
                      >
                        Cancel
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="fees">
            <div className="space-y-6">
              {/* Fee Details Header */}
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold">My Fees</h2>
                  <p className="text-muted-foreground">View and manage your fee payments</p>
                </div>
                <Button
                  onClick={() => setShowFeeDetailsModal(true)}
                  className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                >
                  <Eye className="h-4 w-4 mr-2" />
                  View Fee Details
                </Button>
              </div>

              {/* Fee Management Component */}
              <FeesManagement userRole="student" />
            </div>
          </TabsContent>

          <TabsContent value="leave">
            <LeaveManagement userRole="student" />
          </TabsContent>

          <TabsContent value="timetable">
            <div className="space-y-6">
              {/* Timetable Header */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold">My Timetable</h2>
                  <p className="text-muted-foreground">View your class schedule and manage your academic calendar</p>
                </div>
                <div className="flex gap-2">
                  <Select value={timetableView} onValueChange={(value: 'day' | 'week' | 'month') => setTimetableView(value)}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="day">Day View</SelectItem>
                      <SelectItem value="week">Week View</SelectItem>
                      <SelectItem value="month">Month View</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" onClick={handleExportTimetable}>
                    <Download className="h-4 w-4 mr-2" />
                    Export PDF
                  </Button>
                </div>
              </div>

              {/* Timetable Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="border-l-4 border-l-blue-500">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Total Classes</p>
                        <p className="text-2xl font-bold">{timetable.length}</p>
                      </div>
                      <Calendar className="h-8 w-8 text-blue-500" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-green-500">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Subjects</p>
                        <p className="text-2xl font-bold">{new Set(timetable.map(t => t.subject)).size}</p>
                      </div>
                      <BookOpen className="h-8 w-8 text-green-500" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-purple-500">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Teachers</p>
                        <p className="text-2xl font-bold">{new Set(timetable.map(t => t.teacher)).size}</p>
                      </div>
                      <Users className="h-8 w-8 text-purple-500" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Timetable View */}
              <Card>
                <CardHeader>
                  <CardTitle>
                    {timetableView === 'day' && "Today's Schedule"}
                    {timetableView === 'week' && "Weekly Schedule"}
                    {timetableView === 'month' && "Monthly Overview"}
                  </CardTitle>
                  <CardDescription>Your class schedule and academic calendar</CardDescription>
                </CardHeader>
                <CardContent>
                  {timetableView === 'week' ? (
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left p-3 font-semibold">Time</th>
                            <th className="text-center p-3 font-semibold">Monday</th>
                            <th className="text-center p-3 font-semibold">Tuesday</th>
                            <th className="text-center p-3 font-semibold">Wednesday</th>
                            <th className="text-center p-3 font-semibold">Thursday</th>
                            <th className="text-center p-3 font-semibold">Friday</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[
                            { time: '9:00 - 10:00 AM', monday: 'Mathematics', tuesday: 'Science', wednesday: 'English', thursday: 'History', friday: 'Art' },
                            { time: '10:00 - 11:00 AM', monday: 'English', tuesday: 'Mathematics', wednesday: 'Science', thursday: 'Geography', friday: 'Music' },
                            { time: '11:00 - 12:00 PM', monday: 'Science', tuesday: 'History', wednesday: 'Mathematics', thursday: 'English', friday: 'PE' }
                          ].map((period, index) => (
                            <tr key={index} className="border-b hover:bg-gray-50">
                              <td className="p-3 font-medium text-sm">{period.time}</td>
                              <td className="p-3 text-center">
                                <div className="bg-blue-100 text-blue-800 rounded px-2 py-1 text-xs font-medium">
                                  {period.monday}
                                </div>
                              </td>
                              <td className="p-3 text-center">
                                <div className="bg-green-100 text-green-800 rounded px-2 py-1 text-xs font-medium">
                                  {period.tuesday}
                                </div>
                              </td>
                              <td className="p-3 text-center">
                                <div className="bg-purple-100 text-purple-800 rounded px-2 py-1 text-xs font-medium">
                                  {period.wednesday}
                                </div>
                              </td>
                              <td className="p-3 text-center">
                                <div className="bg-orange-100 text-orange-800 rounded px-2 py-1 text-xs font-medium">
                                  {period.thursday}
                                </div>
                              </td>
                              <td className="p-3 text-center">
                                <div className="bg-pink-100 text-pink-800 rounded px-2 py-1 text-xs font-medium">
                                  {period.friday}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : timetableView === 'day' ? (
                    <div className="space-y-4">
                      {timetable.map((item, index) => (
                        <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-500 rounded-lg">
                              <Calendar className="h-4 w-4 text-white" />
                            </div>
                            <div>
                              <p className="font-medium">{item.subject}</p>
                              <p className="text-sm text-muted-foreground">{item.teacher}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-medium">{item.time}</p>
                            <p className="text-sm text-muted-foreground">{item.day}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {Array.from({ length: 30 }, (_, i) => i + 1).map(day => (
                        <Card key={day} className="p-4">
                          <div className="text-center">
                            <p className="font-medium">Day {day}</p>
                            <div className="mt-2 space-y-1">
                              {timetable.slice(0, Math.min(2, timetable.length)).map((item, idx) => (
                                <div key={idx} className="text-xs bg-blue-100 text-blue-800 rounded px-2 py-1">
                                  {item.subject}
                                </div>
                              ))}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="grades" className="space-y-4">
            <div className="space-y-6">
              {/* Grades Header */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold">Grades & Progress Reports</h2>
                  <p className="text-muted-foreground">View your academic performance and progress tracking</p>
                </div>
                <Button variant="outline" onClick={handleExportGrades}>
                  <Download className="h-4 w-4 mr-2" />
                  Export Report
                </Button>
              </div>

              {/* Overall Performance Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="border-l-4 border-l-blue-500">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Overall GPA</p>
                        <p className="text-3xl font-bold">{stats?.currentGPA ?? 0}</p>
                        <p className="text-sm text-muted-foreground">Grade: {stats?.currentGrade ?? "N/A"}</p>
                      </div>
                      <TrendingUp className="h-8 w-8 text-blue-500" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-green-500">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Attendance Rate</p>
                        <p className="text-3xl font-bold">{stats?.attendanceRate ?? 0}%</p>
                        <p className="text-sm text-muted-foreground">This semester</p>
                      </div>
                      <CheckCircle className="h-8 w-8 text-green-500" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-purple-500">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Assignments</p>
                        <p className="text-3xl font-bold">{stats?.completedAssignments ?? 0}/{stats?.totalAssignments ?? 0}</p>
                        <p className="text-sm text-muted-foreground">Completed</p>
                      </div>
                      <FileText className="h-8 w-8 text-purple-500" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-orange-500">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Class Rank</p>
                        <p className="text-3xl font-bold">3rd</p>
                        <p className="text-sm text-muted-foreground">Out of 25 students</p>
                      </div>
                      <BarChart3 className="h-8 w-8 text-orange-500" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Progress Chart Placeholder */}
              <Card>
                <CardHeader>
                  <CardTitle>Academic Progress Chart</CardTitle>
                  <CardDescription>Your performance trends over time</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-64 flex items-center justify-center bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
                    <div className="text-center">
                      <BarChart3 className="h-12 w-12 text-blue-500 mx-auto mb-4" />
                      <p className="text-muted-foreground">Progress chart visualization</p>
                      <p className="text-sm text-muted-foreground">Chart.js integration would display here</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Detailed Grades */}
              <Card>
                <CardHeader>
                  <CardTitle>Detailed Grade Report</CardTitle>
                  <CardDescription>Your performance breakdown by subject and assignment</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {grades.map((grade, index) => (
                      <div key={index} className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold text-lg">{grade.subject}</h4>
                          <Badge variant="secondary" className={`${
                            grade.grade >= 90 ? 'bg-green-100 text-green-800' :
                            grade.grade >= 80 ? 'bg-blue-100 text-blue-800' :
                            grade.grade >= 70 ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {grade.grade}%
                          </Badge>
                        </div>

                        {/* Progress Bar */}
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Progress</span>
                            <span>{grade.grade}%</span>
                          </div>
                          <Progress value={grade.grade} className="h-2" />
                        </div>

                        {/* Recent Assignments */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="p-3 bg-muted rounded-lg">
                            <p className="text-sm font-medium">Latest Assignment</p>
                            <p className="text-xs text-muted-foreground">Quiz - Chapter {Math.floor(Math.random() * 10) + 1}</p>
                            <p className="text-sm font-semibold text-green-600">{grade.grade}%</p>
                          </div>
                          <div className="p-3 bg-muted rounded-lg">
                            <p className="text-sm font-medium">Average Grade</p>
                            <p className="text-xs text-muted-foreground">This semester</p>
                            <p className="text-sm font-semibold text-blue-600">{grade.grade - Math.floor(Math.random() * 5)}%</p>
                          </div>
                        </div>

                        <div className="text-xs text-muted-foreground">
                          Last updated: {new Date(grade.date).toLocaleDateString()}
                        </div>
                      </div>
                    ))}

                    {grades.length === 0 && (
                      <div className="text-center py-8">
                        <GraduationCap className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-muted-foreground">No grades available yet</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          <TabsContent value="notifications" className="space-y-4">
            <div className="space-y-6">
              {/* Notifications Header */}
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold">Notifications / Announcements</h2>
                  <p className="text-muted-foreground">Stay updated with school announcements and alerts</p>
                </div>
              </div>

              {/* Notifications List */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Notifications</CardTitle>
                  <CardDescription>All your notifications and announcements</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Sample Notification Items */}
                    <div className="flex items-start gap-3 p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="p-2 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-lg">
                        <Bell className="h-4 w-4 text-white" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold">School Holiday Notice</h4>
                          <Badge variant="secondary" className="bg-red-100 text-red-800">Important</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          School will be closed on December 25th for Christmas holiday. Classes resume on January 2nd.
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">Posted: Dec 15, 2024</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-500 rounded-lg">
                        <Bell className="h-4 w-4 text-white" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold">Exam Schedule Update</h4>
                          <Badge variant="secondary" className="bg-blue-100 text-blue-800">Academic</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Final exams for Semester 1 have been rescheduled. Check your timetable for updated dates.
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">Posted: Dec 12, 2024</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg">
                        <Bell className="h-4 w-4 text-white" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold">Fee Payment Reminder</h4>
                          <Badge variant="secondary" className="bg-green-100 text-green-800">Finance</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Your tuition fee payment of ₹5,000 is due by December 31st. Please make payment to avoid late fees.
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">Posted: Dec 10, 2024</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="dashboard" className="space-y-6">
            {/* Personalized Dashboard Header */}
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold">My Dashboard</h2>
                <p className="text-muted-foreground">Welcome back, {currentUser?.first_name}! Here's your personalized overview.</p>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="border-l-4 border-l-blue-500">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Current GPA</p>
                      <p className="text-2xl font-bold">{stats?.currentGPA ?? 0}</p>
                    </div>
                    <BarChart3 className="h-8 w-8 text-blue-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-green-500">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Unread Messages</p>
                      <p className="text-2xl font-bold">{messages.filter(m => !m.read).length}</p>
                    </div>
                    <MessageSquare className="h-8 w-8 text-green-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-orange-500">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Pending Assignments</p>
                      <p className="text-2xl font-bold">{assignments.filter(a => a.status === 'pending').length}</p>
                    </div>
                    <FileText className="h-8 w-8 text-orange-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-purple-500">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Today's Classes</p>
                      <p className="text-2xl font-bold">{todayTimetable.length}</p>
                    </div>
                    <Calendar className="h-8 w-8 text-purple-500" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Dashboard Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent Messages */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    Recent Messages
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {recentMessages.length > 0 ? (
                      recentMessages.map((message) => (
                        <div key={message.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex-1">
                            <p className="font-medium text-sm">{message.sender}</p>
                            <p className="text-xs text-muted-foreground">{message.subject}</p>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {new Date(message.timestamp).toLocaleDateString()}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">No recent messages</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Today's Timetable */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    Today's Schedule
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {todayTimetable.length > 0 ? (
                      todayTimetable.map((item, index) => (
                        <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <p className="font-medium text-sm">{item.subject}</p>
                            <p className="text-xs text-muted-foreground">{item.teacher}</p>
                          </div>
                          <span className="text-sm font-medium">{item.time}</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">No classes scheduled for today</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Upcoming Assignments */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Upcoming Assignments
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {upcomingAssignments.length > 0 ? (
                      upcomingAssignments.map((assignment) => (
                        <div key={assignment.id} className="p-3 border rounded-lg">
                          <p className="font-medium text-sm">{assignment.title}</p>
                          <p className="text-xs text-muted-foreground">
                            Due: {new Date(assignment.dueDate).toLocaleDateString()}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">No upcoming assignments</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      variant="outline"
                      className="h-16 flex flex-col items-center gap-2"
                      onClick={() => setShowNewMessageDialog(true)}
                    >
                      <MessageSquare className="h-5 w-5" />
                      <span className="text-xs">New Message</span>
                    </Button>
                    <Button
                      variant="outline"
                      className="h-16 flex flex-col items-center gap-2"
                      onClick={() => setActiveTab("assignments")}
                    >
                      <FileText className="h-5 w-5" />
                      <span className="text-xs">Submit Assignment</span>
                    </Button>
                    <Button
                      variant="outline"
                      className="h-16 flex flex-col items-center gap-2"
                      onClick={() => setActiveTab("timetable")}
                    >
                      <Calendar className="h-5 w-5" />
                      <span className="text-xs">View Schedule</span>
                    </Button>
                    <Button
                      variant="outline"
                      className="h-16 flex flex-col items-center gap-2"
                      onClick={() => setActiveTab("grades")}
                    >
                      <BarChart3 className="h-5 w-5" />
                      <span className="text-xs">Check Grades</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="profile" className="space-y-4">
            <div className="space-y-6">
              {/* Profile Header */}
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold">Profile / Account Settings</h2>
                  <p className="text-muted-foreground">Manage your personal information and account preferences</p>
                </div>
              </div>

              {/* Profile Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Personal Information</CardTitle>
                  <CardDescription>Update your profile details</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">First Name</label>
                      <input
                        type="text"
                        defaultValue={currentUser?.first_name || ""}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        placeholder="Enter your first name"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Last Name</label>
                      <input
                        type="text"
                        defaultValue={currentUser?.last_name || ""}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        placeholder="Enter your last name"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Email</label>
                      <input
                        type="email"
                        defaultValue={currentUser?.email || ""}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        placeholder="Enter your email"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Phone</label>
                      <input
                        type="tel"
                        className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        placeholder="Enter your phone number"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 pt-4">
                    <Button
                      className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                      onClick={() => {
                        toast({
                          title: "Profile Updated",
                          description: "Your profile information has been updated successfully.",
                        })
                      }}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Update Profile
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Account Settings */}
              <Card>
                <CardHeader>
                  <CardTitle>Account Settings</CardTitle>
                  <CardDescription>Manage your account security and preferences</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Current Password</label>
                    <input
                      type="password"
                      className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      placeholder="Enter current password"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">New Password</label>
                    <input
                      type="password"
                      className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      placeholder="Enter new password"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Confirm New Password</label>
                    <input
                      type="password"
                      className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      placeholder="Confirm new password"
                    />
                  </div>
                  <div className="flex gap-2 pt-4">
                    <Button
                      className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                      onClick={() => {
                        toast({
                          title: "Password Changed",
                          description: "Your password has been changed successfully.",
                        })
                      }}
                    >
                      <Settings className="h-4 w-4 mr-2" />
                      Change Password
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="messages" className="space-y-4">
            <div className="space-y-6">
              {/* Messages Header */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold">Class Messages</h2>
                  <p className="text-muted-foreground">Communicate with your teachers and classmates</p>
                </div>
                <Button
                  className="bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-600 hover:to-rose-700"
                  onClick={() => setShowNewMessageDialog(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  New Message
                </Button>
              </div>

              {/* Search and Filter */}
              <Card>
                <CardContent className="pt-6">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1">
                      <Input
                        placeholder="Search messages by sender, subject, or content..."
                        value={messageSearchTerm}
                        onChange={(e) => setMessageSearchTerm(e.target.value)}
                        className="w-full"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Select defaultValue="all">
                        <SelectTrigger className="w-32">
                          <SelectValue placeholder="Filter" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Messages</SelectItem>
                          <SelectItem value="unread">Unread</SelectItem>
                          <SelectItem value="teachers">From Teachers</SelectItem>
                          <SelectItem value="classmates">From Classmates</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select defaultValue="newest">
                        <SelectTrigger className="w-32">
                          <SelectValue placeholder="Sort" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="newest">Newest First</SelectItem>
                          <SelectItem value="oldest">Oldest First</SelectItem>
                          <SelectItem value="sender">By Sender</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Messages List */}
              <Card>
                <CardHeader>
                  <CardTitle>Messages ({messages.length})</CardTitle>
                  <CardDescription>Your class-based communications</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {messages
                      .filter(message =>
                        message.sender.toLowerCase().includes(messageSearchTerm.toLowerCase()) ||
                        message.subject.toLowerCase().includes(messageSearchTerm.toLowerCase()) ||
                        message.content.toLowerCase().includes(messageSearchTerm.toLowerCase())
                      )
                      .map((message) => (
                        <div key={message.id} className={`flex items-start gap-3 p-4 border rounded-lg hover:bg-muted/50 transition-colors ${!message.read ? 'bg-blue-50 border-blue-200' : ''}`}>
                          <Avatar>
                            <AvatarFallback>
                              {message.sender.split(' ').map((n: string) => n[0]).join('')}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <h4 className="font-semibold flex items-center gap-2">
                                {message.sender}
                                {!message.read && (
                                  <Badge variant="secondary" className="bg-blue-100 text-blue-800 text-xs">
                                    New
                                  </Badge>
                                )}
                              </h4>
                              <span className="text-xs text-muted-foreground">
                                {new Date(message.timestamp).toLocaleString()}
                              </span>
                            </div>
                            <p className="font-medium text-sm mt-1">{message.subject}</p>
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                              {message.content}
                            </p>
                            <div className="flex gap-2 mt-3">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedMessage(message)
                                  toast({
                                    title: "Message Details",
                                    description: `From: ${message.sender}\nSubject: ${message.subject}\nContent: ${message.content}`,
                                  })
                                }}
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                View
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  toast({
                                    title: "Reply Feature",
                                    description: "Reply functionality would be implemented here.",
                                  })
                                }}
                              >
                                <Send className="h-3 w-3 mr-1" />
                                Reply
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    {messages.length === 0 && (
                      <div className="text-center py-8">
                        <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-muted-foreground">No messages yet</p>
                        <Button
                          variant="outline"
                          className="mt-4"
                          onClick={() => setShowNewMessageDialog(true)}
                        >
                          Send Your First Message
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="library" className="space-y-4">
            <div className="space-y-6">
              {/* Library Header */}
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold">Library</h2>
                  <p className="text-muted-foreground">Access library resources and manage borrowed books</p>
                </div>
              </div>

              {/* Library Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="border-l-4 border-l-gradient-primary">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Books Borrowed</p>
                        <p className="text-2xl font-bold">3</p>
                      </div>
                      <Library className="h-8 w-8 text-gradient-primary" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-gradient-secondary">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Due Soon</p>
                        <p className="text-2xl font-bold">1</p>
                      </div>
                      <AlertCircle className="h-8 w-8 text-gradient-secondary" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-gradient-accent">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Overdue</p>
                        <p className="text-2xl font-bold">0</p>
                      </div>
                      <Clock className="h-8 w-8 text-gradient-accent" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Borrowed Books */}
              <Card>
                <CardHeader>
                  <CardTitle>My Borrowed Books</CardTitle>
                  <CardDescription>Books currently borrowed from the library</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Sample Book Items */}
                    <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-br from-emerald-500 to-green-500 rounded-lg">
                          <BookOpen className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <h4 className="font-semibold">Advanced Mathematics</h4>
                          <p className="text-sm text-muted-foreground">Author: John Smith</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Due: Dec 20, 2024</Badge>
                        <p className="text-xs text-muted-foreground mt-1">Borrowed: Dec 6, 2024</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg">
                          <BookOpen className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <h4 className="font-semibold">Chemistry Fundamentals</h4>
                          <p className="text-sm text-muted-foreground">Author: Jane Doe</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="secondary" className="bg-green-100 text-green-800">Due: Jan 5, 2025</Badge>
                        <p className="text-xs text-muted-foreground mt-1">Borrowed: Nov 20, 2024</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-br from-purple-500 to-violet-500 rounded-lg">
                          <BookOpen className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <h4 className="font-semibold">English Literature</h4>
                          <p className="text-sm text-muted-foreground">Author: Robert Johnson</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="secondary" className="bg-green-100 text-green-800">Due: Jan 10, 2025</Badge>
                        <p className="text-xs text-muted-foreground mt-1">Borrowed: Nov 25, 2024</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Library Catalog Link */}
              <Card>
                <CardHeader>
                  <CardTitle>Library Catalog</CardTitle>
                  <CardDescription>Browse and search for books in our library</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    className="w-full bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700"
                    onClick={() => {
                      toast({
                        title: "Library Catalog",
                        description: "Library catalog functionality would open in a new window.",
                      })
                    }}
                  >
                    <Library className="h-4 w-4 mr-2" />
                    Open Library Catalog
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="add-student" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Add Classmate</CardTitle>
                <CardDescription>
                  Connect with other students in your class or school
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">First Name</label>
                    <input
                      type="text"
                      className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      placeholder="Enter classmate's first name"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Last Name</label>
                    <input
                      type="text"
                      className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      placeholder="Enter classmate's last name"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Email</label>
                    <input
                      type="email"
                      className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      placeholder="Enter classmate's email"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Class</label>
                    <select className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                      <option value="">Select Class</option>
                      {classes.map((cls) => (
                        <option key={cls.id} value={cls.name}>{cls.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex gap-2 pt-4">
                  <Button
                    className="bg-gradient-to-r from-cyan-500 to-teal-600 hover:from-cyan-600 hover:to-teal-700"
                    onClick={() => {
                      toast({
                        title: "Add Classmate",
                        description: "Add classmate functionality would be implemented here.",
                      })
                    }}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Classmate
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      toast({
                        title: "Search Students",
                        description: "Search existing students functionality would be implemented here.",
                      })
                    }}
                  >
                    Search Existing Students
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent Connections</CardTitle>
                <CardDescription>Your recently added classmates</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>JD</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">John Doe</p>
                        <p className="text-sm text-muted-foreground">Class 10-A</p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      Connected
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>SM</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">Sarah Miller</p>
                        <p className="text-sm text-muted-foreground">Class 10-A</p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      Connected
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* New Message Dialog */}
      <Dialog open={showNewMessageDialog} onOpenChange={setShowNewMessageDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Send New Message</DialogTitle>
            <DialogDescription>
              Send a message to your teachers or classmates within your class.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="recipient">Recipient</Label>
              <Select value={newMessage.recipient} onValueChange={(value) => setNewMessage({...newMessage, recipient: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="Select recipient" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Mr. Thompson">Mr. Thompson (Mathematics)</SelectItem>
                  <SelectItem value="Ms. Davis">Ms. Davis (Science)</SelectItem>
                  <SelectItem value="Class">Entire Class</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                placeholder="Message subject"
                value={newMessage.subject}
                onChange={(e) => setNewMessage({...newMessage, subject: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="content">Message</Label>
              <Textarea
                id="content"
                placeholder="Type your message here..."
                value={newMessage.content}
                onChange={(e) => setNewMessage({...newMessage, content: e.target.value})}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewMessageDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleSendMessage} disabled={isSendingMessage}>
              {isSendingMessage ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Send Message
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assignment Submission Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={showSubmitConfirmation}
        onClose={() => setShowSubmitConfirmation(false)}
        onConfirm={handleSubmitAssignment}
        title="Confirm Assignment Submission"
        description={`Are you sure you want to submit ${uploadedFiles.length} file(s) for "${selectedAssignment?.title}"? This action cannot be undone.`}
        confirmText="Submit Assignment"
        variant="default"
        isLoading={isUploading}
      />

      {/* Fee Details Modal */}
      <FeeDetailsModal
        isOpen={showFeeDetailsModal}
        onClose={() => setShowFeeDetailsModal(false)}
        studentId={currentUser?.id}
        studentName={`${currentUser?.first_name} ${currentUser?.last_name}`}
      />
    </div>
  )
})