from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from .models import *

# === User and Auth Serializers ===

class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = ['phone', 'address', 'class_name', 'subject']

class UserSerializer(serializers.ModelSerializer):
    profile = UserProfileSerializer(read_only=True)
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role', 'profile']

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        serializer = UserSerializer(self.user)
        data['user'] = serializer.data
        return data

# === Admin Action Serializers ===

class AdminUserUpdateSerializer(serializers.Serializer):
    """
    Serializer for the admin action to update a user's credentials.
    """
    user_id = serializers.IntegerField(required=True)
    username = serializers.CharField(required=False, allow_blank=False)
    password = serializers.CharField(required=False, allow_blank=False, style={'input_type': 'password'})

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("This username is already taken.")
        return value
    
    def validate_password(self, value):
        validate_password(value)
        return value

# === Model Serializers with Create/Update Logic ===

class StudentSerializer(serializers.ModelSerializer):
    user = UserSerializer()
    school_class = serializers.StringRelatedField() # Display class name instead of ID

    class Meta:
        model = Student
        fields = '__all__'

    @transaction.atomic
    def create(self, validated_data):
        user_data = validated_data.pop('user')
        # Note: Password should be set during creation, assuming a default or passed in
        user = User.objects.create_user(
            username=user_data['username'],
            email=user_data.get('email', ''),
            first_name=user_data.get('first_name', ''),
            last_name=user_data.get('last_name', ''),
            role=User.Role.STUDENT
        )
        student = Student.objects.create(user=user, **validated_data)
        return student

    @transaction.atomic
    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', {})
        user = instance.user

        user.email = user_data.get('email', user.email)
        user.first_name = user_data.get('first_name', user.first_name)
        user.last_name = user_data.get('last_name', user.last_name)
        user.save()

        instance.school_class = validated_data.get('school_class', instance.school_class)
        instance.save()
        return instance

class TeacherSerializer(serializers.ModelSerializer):
    user = UserSerializer()
    class Meta:
        model = Teacher
        fields = '__all__'

class PeriodSerializer(serializers.ModelSerializer):
    class Meta:
        model = Period
        fields = '__all__'

class TimetableSerializer(serializers.ModelSerializer):
    teacher = TeacherSerializer(read_only=True, allow_null=True)
    period = PeriodSerializer(read_only=True) # <-- Use the new serializer

    class Meta:
        model = Timetable
        fields = '__all__'

class FeeTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = FeeType
        fields = '__all__'

class FeeSerializer(serializers.ModelSerializer):
    student = StudentSerializer(read_only=True)
    class Meta:
        model = Fee
        fields = '__all__'

class PaymentSerializer(serializers.ModelSerializer):
    fee = FeeSerializer(read_only=True)
    processed_by = UserSerializer(read_only=True)

    class Meta:
        model = Payment
        fields = '__all__'
        read_only_fields = ['payment_date', 'processed_by']

    def create(self, validated_data):
        # Set the processed_by field to the current user
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            validated_data['processed_by'] = request.user
        return super().create(validated_data)

class AttendanceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Attendance
        fields = '__all__'

class LeaveRequestSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    class Meta:
        model = LeaveRequest
        fields = '__all__'
        read_only_fields = ['user']
    def create(self, validated_data):
      validated_data['user'] = self.context['request'].user
      return super().create(validated_data)

class AssignmentSerializer(serializers.ModelSerializer):
    teacher = TeacherSerializer(read_only=True)
    class Meta:
        model = Assignment
        fields = ['id', 'title', 'description', 'due_date', 'school_class', 'teacher', 'created_at', 'allow_file_upload']
        read_only_fields = ['created_at']

    def create(self, validated_data):
        # Set the teacher based on the current user
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            try:
                teacher = Teacher.objects.get(user=request.user)
                validated_data['teacher'] = teacher
            except Teacher.DoesNotExist:
                raise serializers.ValidationError("Teacher profile not found for current user.")
        return super().create(validated_data)

class AssignmentSubmissionSerializer(serializers.ModelSerializer):
    student = StudentSerializer(read_only=True)
    assignment = AssignmentSerializer(read_only=True)
    graded_by = TeacherSerializer(read_only=True)
    is_late = serializers.SerializerMethodField()

    class Meta:
        model = AssignmentSubmission
        fields = [
            'id', 'assignment', 'student', 'submitted_at', 'status', 'text_content',
            'file_name', 'file_data', 'file_mime_type', 'grade', 'feedback',
            'graded_at', 'graded_by', 'is_late'
        ]
        read_only_fields = ['submitted_at', 'graded_at', 'graded_by']

    def get_is_late(self, obj):
        return obj.is_late()

    def create(self, validated_data):
        # Set the student based on the current user
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            try:
                student = Student.objects.get(user=request.user)
                validated_data['student'] = student
            except Student.DoesNotExist:
                raise serializers.ValidationError("Student profile not found for current user.")
        return super().create(validated_data)
class SchoolClassSerializer(serializers.ModelSerializer):
    class Meta:
        model = SchoolClass
        fields = '__all__'

class SchoolSerializer(serializers.ModelSerializer):
    logo_url = serializers.SerializerMethodField()

    class Meta:
        model = School
        fields = [
            'id', 'name', 'address', 'phone', 'email', 'website',
            'logo', 'logo_url', 'google_upi_id', 'razorpay_id',
            'academic_year', 'school_timings', 'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at']

    def get_logo_url(self, obj):
        if obj.logo:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.logo.url)
        return None

class SchoolSettingSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = SchoolSetting
        fields = [
            'id', 'key', 'label', 'value', 'setting_type', 'required',
            'description', 'file_data', 'file_name', 'file_mime_type',
            'file_url', 'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at', 'file_url']

    def get_file_url(self, obj):
        if obj.file_data and obj.file_mime_type:
            # For binary data, we could return a data URL or serve it via a view
            # For now, return None as we'll handle file display on frontend
            return None
        return None

    def create(self, validated_data):
        # Get the school (assuming single school setup)
        school = School.objects.first()
        if not school:
            school = School.objects.create(
                name="Springfield High School",
                academic_year="2024-2025",
                school_timings="8:00 AM - 3:00 PM"
            )
        validated_data['school'] = school
        return super().create(validated_data)

class GradeSerializer(serializers.ModelSerializer):
    assignment = AssignmentSerializer(read_only=True)
    class Meta:
        model = Grade
        fields = ['id', 'assignment', 'score', 'graded_date']
class SetPasswordSerializer(serializers.Serializer):
    """
    Serializer for the set password action.
    Validates that a user_id and a new_password are provided.
    """
    user_id = serializers.IntegerField(required=True)
    new_password = serializers.CharField(required=True, style={'input_type': 'password'})

    def validate_new_password(self, value):
        # You can add password strength validation here if desired
        if len(value) < 8:
            raise serializers.ValidationError("Password must be at least 8 characters long.")
        return value

class PasswordResetRequestSerializer(serializers.Serializer):
    """
    Serializer for password reset request.
    Accepts either username or email.
    """
    identifier = serializers.CharField(required=True, help_text="Username or email address")

    def validate_identifier(self, value):
        if not value:
            raise serializers.ValidationError("This field is required.")

        # Check if it's a valid email or username format
        from django.core.validators import validate_email
        import re

        try:
            validate_email(value)
            # It's a valid email, check if user exists
            if not User.objects.filter(email__iexact=value).exists():
                raise serializers.ValidationError("No account found with this email address.")
        except:
            # Not a valid email, treat as username
            if not re.match(r'^[a-zA-Z0-9]{3,20}$', value):
                raise serializers.ValidationError("Please enter a valid email address or username (3-20 alphanumeric characters).")
            if not User.objects.filter(username__iexact=value).exists():
                raise serializers.ValidationError("No account found with this username.")

        return value

class PasswordResetConfirmSerializer(serializers.Serializer):
    """
    Serializer for password reset confirmation.
    """
    token = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, style={'input_type': 'password'})

    def validate_new_password(self, value):
        if len(value) < 8:
            raise serializers.ValidationError("Password must be at least 8 characters long.")
        return value

# === Task Serializers ===

class TaskSerializer(serializers.ModelSerializer):
    teacher = TeacherSerializer(read_only=True)
    priority_display = serializers.CharField(source='get_priority_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    task_type_display = serializers.CharField(source='get_task_type_display', read_only=True)

    class Meta:
        model = Task
        fields = [
            'id', 'teacher', 'title', 'description', 'task_type', 'task_type_display',
            'priority', 'priority_display', 'status', 'status_display',
            'due_date', 'due_time', 'created_at', 'updated_at', 'completed_at'
        ]
        read_only_fields = ['created_at', 'updated_at', 'completed_at']

    def create(self, validated_data):
        # Set the teacher based on the current user
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            try:
                teacher = Teacher.objects.get(user=request.user)
                validated_data['teacher'] = teacher
            except Teacher.DoesNotExist:
                raise serializers.ValidationError("Teacher profile not found for current user.")
        return super().create(validated_data)

# === Reimbursement Serializers ===

class ReimbursementTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReimbursementType
        fields = ['id', 'name', 'description', 'max_amount', 'requires_approval', 'created_at']
        read_only_fields = ['created_at']

class ReimbursementSerializer(serializers.ModelSerializer):
    teacher = serializers.SerializerMethodField()
    reimbursement_type = ReimbursementTypeSerializer(read_only=True)
    reviewed_by = UserSerializer(read_only=True)

    class Meta:
        model = Reimbursement
        fields = [
            'id', 'teacher', 'reimbursement_type', 'amount', 'description',
            'receipt_file_name', 'receipt_file_data', 'receipt_file_mime_type',
            'status', 'submitted_at', 'reviewed_at', 'reviewed_by', 'review_notes'
        ]
        read_only_fields = ['submitted_at', 'reviewed_at', 'reviewed_by']

    def get_teacher(self, obj):
        return TeacherSerializer(obj.teacher).data

    def create(self, validated_data):
        # Set the teacher based on the current user
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            try:
                teacher = Teacher.objects.get(user=request.user)
                validated_data['teacher'] = teacher
            except Teacher.DoesNotExist:
                raise serializers.ValidationError("Teacher profile not found for current user.")
        return super().create(validated_data)

# === User and Auth Serializers ===

