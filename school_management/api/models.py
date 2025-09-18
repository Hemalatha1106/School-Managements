from django.db import models
from django.contrib.auth.models import AbstractUser
from django.utils import timezone

# === School Settings Model ===

class School(models.Model):
    name = models.CharField(max_length=200, default="Springfield High School")
    address = models.TextField(blank=True, null=True)
    phone = models.CharField(max_length=20, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    website = models.URLField(blank=True, null=True)
    logo = models.ImageField(upload_to='school_logos/', blank=True, null=True)
    google_upi_id = models.CharField(max_length=100, blank=True, null=True, help_text="Google UPI ID for fee payments")
    razorpay_id = models.CharField(max_length=100, blank=True, null=True, help_text="Razorpay merchant ID")
    academic_year = models.CharField(max_length=20, default="2024-2025")
    school_timings = models.CharField(max_length=50, default="8:00 AM - 3:00 PM")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "School"
        verbose_name_plural = "School Settings"

    def __str__(self):
        return self.name

# === User and Profile Models ===

class User(AbstractUser):
    class Role(models.TextChoices):
        PRINCIPAL = "principal", "Principal"
        TEACHER = "teacher", "Teacher"
        STUDENT = "student", "Student"

    role = models.CharField(max_length=10, choices=Role.choices, default=Role.STUDENT)

class Period(models.Model):
    period_number = models.PositiveIntegerField(unique=True, help_text="e.g., 1 for 1st period")
    start_time = models.TimeField()
    end_time = models.TimeField()

    class Meta:
        ordering = ['period_number']

    def __str__(self):
        return f"Period {self.period_number} ({self.start_time.strftime('%H:%M')} - {self.end_time.strftime('%H:%M')})"

class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    phone = models.CharField(max_length=20, blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    class_name = models.CharField(max_length=100, blank=True, null=True)
    subject = models.CharField(max_length=100, blank=True, null=True)

    def __str__(self):
        return self.user.username

# === Academic Models ===

class SchoolClass(models.Model):
    name = models.CharField(max_length=100, unique=True)
    teacher = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='taught_classes', limit_choices_to={'role': User.Role.TEACHER})
    
    def __str__(self):
        return self.name

# === Dynamic School Settings Model ===

class SchoolSetting(models.Model):
    class SettingType(models.TextChoices):
        TEXT = 'text', 'Text'
        EMAIL = 'email', 'Email'
        URL = 'url', 'URL'
        TEXTAREA = 'textarea', 'Textarea'
        FILE = 'file', 'File'

    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='settings')
    key = models.CharField(max_length=100, help_text="Unique key for the setting")
    label = models.CharField(max_length=200, help_text="Display label for the setting")
    value = models.TextField(blank=True, help_text="The setting value")
    setting_type = models.CharField(max_length=20, choices=SettingType.choices, default=SettingType.TEXT)
    required = models.BooleanField(default=False, help_text="Whether this setting is required")
    description = models.TextField(blank=True, help_text="Optional description")
    file_data = models.BinaryField(blank=True, null=True, help_text="Binary data for file uploads")
    file_name = models.CharField(max_length=255, blank=True, help_text="Original file name")
    file_mime_type = models.CharField(max_length=100, blank=True, help_text="File MIME type")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('school', 'key')
        ordering = ['created_at']

    def __str__(self):
        return f"{self.school.name}: {self.label}"

class Student(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, primary_key=True, limit_choices_to={'role': User.Role.STUDENT})
    school_class = models.ForeignKey(SchoolClass, on_delete=models.SET_NULL, null=True, blank=True, related_name='students')

    def __str__(self):
        return self.user.get_full_name() or self.user.username

class Teacher(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, primary_key=True, limit_choices_to={'role': User.Role.TEACHER})
    salary = models.DecimalField(max_digits=10, decimal_places=2, default=0.00, help_text="Monthly salary in rupees")

    def __str__(self):
        return self.user.get_full_name() or self.user.username

class Attendance(models.Model):
    class Status(models.TextChoices):
        PRESENT = 'present', 'Present'
        ABSENT = 'absent', 'Absent'
        LATE = 'late', 'Late'

    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='attendance_records')
    date = models.DateField()
    status = models.CharField(max_length=10, choices=Status.choices)
    
    class Meta:
        unique_together = ('student', 'date')

class Timetable(models.Model):
    class Day(models.TextChoices):
        MONDAY = 'MON', 'Monday'
        TUESDAY = 'TUE', 'Tuesday'
        WEDNESDAY = 'WED', 'Wednesday'
        THURSDAY = 'THU', 'Thursday'
        FRIDAY = 'FRI', 'Friday'

    school_class = models.ForeignKey(SchoolClass, on_delete=models.CASCADE, related_name='timetable_entries')
    day_of_week = models.CharField(max_length=3, choices=Day.choices)
    start_time = models.TimeField()
    end_time = models.TimeField()
    subject = models.CharField(max_length=100)
    teacher = models.ForeignKey(Teacher, on_delete=models.SET_NULL, null=True)

class Assignment(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    due_date = models.DateField()
    school_class = models.ForeignKey(SchoolClass, on_delete=models.CASCADE, related_name='assignments')
    teacher = models.ForeignKey(Teacher, on_delete=models.CASCADE, related_name='created_assignments')
    created_at = models.DateTimeField(auto_now_add=True)
    allow_file_upload = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.title} for {self.school_class.name}"

class AssignmentSubmission(models.Model):
    class Status(models.TextChoices):
        SUBMITTED = 'submitted', 'Submitted'
        GRADED = 'graded', 'Graded'
        LATE = 'late', 'Late'

    assignment = models.ForeignKey(Assignment, on_delete=models.CASCADE, related_name='submissions')
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='assignment_submissions')
    submitted_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.SUBMITTED)
    text_content = models.TextField(blank=True)
    file_name = models.CharField(max_length=255, blank=True)
    file_data = models.BinaryField(blank=True, null=True)
    file_mime_type = models.CharField(max_length=100, blank=True)
    grade = models.PositiveIntegerField(null=True, blank=True)  # Score out of 100
    feedback = models.TextField(blank=True)
    graded_at = models.DateTimeField(null=True, blank=True)
    graded_by = models.ForeignKey(Teacher, on_delete=models.SET_NULL, null=True, blank=True, related_name='graded_submissions')

    class Meta:
        unique_together = ('assignment', 'student')

    def __str__(self):
        return f"{self.student.user.get_full_name()} - {self.assignment.title}"

    def is_late(self):
        return self.submitted_at.date() > self.assignment.due_date

class Grade(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='grades')
    assignment = models.ForeignKey(Assignment, on_delete=models.CASCADE, related_name='grades')
    score = models.PositiveIntegerField() # Score out of 100
    graded_date = models.DateField(auto_now_add=True)

    def __str__(self):
        return f"Grade for {self.student} on {self.assignment.title}: {self.score}%"

# === Finance Models ===

class FeeType(models.Model):
    class Category(models.TextChoices):
        ADMISSION = "Admission", "Admission"
        ANNUAL = "Annual", "Annual"
        TUITION = "Tuition", "Tuition"
        TRANSPORT = "Transport", "Transport"
        OTHER = "Other", "Other"

    name = models.CharField(max_length=100, unique=True)
    description = models.CharField(max_length=255, blank=True)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    category = models.CharField(max_length=20, choices=Category.choices)

    def __str__(self):
        return f"{self.name} ({self.category}) - ₹{self.amount}"

class Fee(models.Model):
    class Status(models.TextChoices):
        PAID = 'paid', 'Paid'
        UNPAID = 'unpaid', 'Unpaid'
        PARTIAL = 'partial', 'Partial'

    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='fees')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    due_date = models.DateField()
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.UNPAID)

    def __str__(self):
        return f"Fee for {self.student} due {self.due_date} - {self.status}"

class Payment(models.Model):
    class PaymentMethod(models.TextChoices):
        UPI = 'upi', 'UPI'
        CASH = 'cash', 'Cash'
        BANK_TRANSFER = 'bank_transfer', 'Bank Transfer'
        CHEQUE = 'cheque', 'Cheque'
        OTHER = 'other', 'Other'

    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        COMPLETED = 'completed', 'Completed'
        FAILED = 'failed', 'Failed'
        CANCELLED = 'cancelled', 'Cancelled'

    fee = models.ForeignKey(Fee, on_delete=models.CASCADE, related_name='payments')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    payment_method = models.CharField(max_length=20, choices=PaymentMethod.choices, default=PaymentMethod.UPI)
    transaction_id = models.CharField(max_length=100, blank=True, null=True, help_text="UPI transaction ID or reference number")
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    payment_date = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True, null=True)
    processed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='processed_payments')

    class Meta:
        ordering = ['-payment_date']

    def __str__(self):
        return f"Payment of ₹{self.amount} for {self.fee.student} - {self.status}"

    def save(self, *args, **kwargs):
        # If payment is completed and fee is not already paid, update fee status
        if self.status == self.Status.COMPLETED and self.fee.status != Fee.Status.PAID:
            # Check if total payments for this fee equal or exceed the fee amount
            total_paid = Payment.objects.filter(
                fee=self.fee,
                status=self.Status.COMPLETED
            ).aggregate(total=models.Sum('amount'))['total'] or 0

            if total_paid + self.amount >= self.fee.amount:
                self.fee.status = Fee.Status.PAID
                self.fee.save()

        super().save(*args, **kwargs)

# === Leave & Notification Models ===

class LeaveRequest(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='leave_requests')
    start_date = models.DateField()
    end_date = models.DateField()
    reason = models.TextField()
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)

class Notification(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    title = models.CharField(max_length=200)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Notification for {self.user.username}: {self.title}"

# === Task Management Models ===

class Task(models.Model):
    class Priority(models.TextChoices):
        LOW = 'low', 'Low'
        MEDIUM = 'medium', 'Medium'
        HIGH = 'high', 'High'
        URGENT = 'urgent', 'Urgent'

    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        IN_PROGRESS = 'in_progress', 'In Progress'
        COMPLETED = 'completed', 'Completed'
        CANCELLED = 'cancelled', 'Cancelled'

    class TaskType(models.TextChoices):
        LESSON_PLANNING = 'lesson_planning', 'Lesson Planning'
        GRADE_ASSIGNMENTS = 'grade_assignments', 'Grade Assignments'
        ATTENDANCE_MARKING = 'attendance_marking', 'Attendance Marking'
        PARENT_MEETINGS = 'parent_meetings', 'Parent Meetings'
        CLASS_PREPARATION = 'class_preparation', 'Class Preparation'
        ADMINISTRATIVE = 'administrative', 'Administrative'
        OTHER = 'other', 'Other'

    teacher = models.ForeignKey(Teacher, on_delete=models.CASCADE, related_name='tasks')
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    task_type = models.CharField(max_length=20, choices=TaskType.choices, default=TaskType.OTHER)
    priority = models.CharField(max_length=10, choices=Priority.choices, default=Priority.MEDIUM)
    status = models.CharField(max_length=15, choices=Status.choices, default=Status.PENDING)
    due_date = models.DateField()
    due_time = models.TimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['due_date', 'due_time', 'priority']

    def __str__(self):
        return f"{self.teacher.user.get_full_name()}: {self.title}"

    def mark_completed(self):
        """Mark the task as completed and set completion timestamp."""
        self.status = self.Status.COMPLETED
        self.completed_at = timezone.now()
        self.save()

    def mark_in_progress(self):
        """Mark the task as in progress."""
        self.status = self.Status.IN_PROGRESS
        self.save()

# === Reimbursement Models ===

class ReimbursementType(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    max_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    requires_approval = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

class Reimbursement(models.Model):
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'
        PAID = 'paid', 'Paid'

    teacher = models.ForeignKey(Teacher, on_delete=models.CASCADE, related_name='reimbursements')
    reimbursement_type = models.ForeignKey(ReimbursementType, on_delete=models.CASCADE, related_name='reimbursements')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    description = models.TextField()
    receipt_file_name = models.CharField(max_length=255, blank=True)
    receipt_file_data = models.BinaryField(blank=True, null=True)
    receipt_file_mime_type = models.CharField(max_length=100, blank=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    submitted_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_reimbursements')
    review_notes = models.TextField(blank=True)

    def __str__(self):
        return f"{self.teacher.user.get_full_name()} - {self.reimbursement_type.name} - ₹{self.amount}"