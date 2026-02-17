#!/usr/bin/env python3
import requests
import sys
from datetime import datetime
import json

class KnowFlowAPITester:
    def __init__(self, base_url="https://knowflow-12.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.session_token = "test_session_1771329560457"
        self.user_id = "test-student-1771329560457"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None, cookies=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        
        # Set default headers
        default_headers = {'Content-Type': 'application/json'}
        if self.session_token:
            default_headers['Authorization'] = f'Bearer {self.session_token}'
        
        # Merge with custom headers if provided
        if headers:
            default_headers.update(headers)

        # Set cookies if provided
        request_cookies = {}
        if cookies:
            request_cookies.update(cookies)
        if self.session_token:
            request_cookies['session_token'] = self.session_token

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        print(f"   Method: {method}")
        print(f"   Expected Status: {expected_status}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=default_headers, cookies=request_cookies, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=default_headers, cookies=request_cookies, timeout=30)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=default_headers, cookies=request_cookies, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=default_headers, cookies=request_cookies, timeout=30)

            success = response.status_code == expected_status
            
            result = {
                "name": name,
                "method": method,
                "endpoint": endpoint,
                "expected_status": expected_status,
                "actual_status": response.status_code,
                "success": success,
                "response_data": None,
                "error": None
            }

            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                
                try:
                    if response.content:
                        response_data = response.json()
                        result["response_data"] = response_data
                        print(f"   Response Preview: {str(response_data)[:200]}...")
                    return success, response_data if response.content else {}
                except json.JSONDecodeError:
                    print(f"   Non-JSON response: {response.text[:100]}...")
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json() if response.content else {"detail": "No content"}
                    print(f"   Error: {error_data}")
                    result["error"] = error_data
                except json.JSONDecodeError:
                    print(f"   Error Text: {response.text[:200]}...")
                    result["error"] = response.text[:200]
                
            self.test_results.append(result)
            return success, {}

        except requests.exceptions.RequestException as e:
            print(f"❌ Failed - Network Error: {str(e)}")
            result = {
                "name": name,
                "method": method,
                "endpoint": endpoint,
                "expected_status": expected_status,
                "actual_status": "ERROR",
                "success": False,
                "response_data": None,
                "error": str(e)
            }
            self.test_results.append(result)
            return False, {}

    def test_auth_endpoints(self):
        """Test authentication endpoints"""
        print("\n" + "="*50)
        print("TESTING AUTHENTICATION ENDPOINTS")
        print("="*50)
        
        # Test /auth/me endpoint
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        
        if success and response:
            print(f"   User Info: {response.get('name', 'N/A')} - {response.get('role', 'N/A')} - Credits: {response.get('credits', 'N/A')}")
        
        # Test logout endpoint
        self.run_test(
            "Logout User",
            "POST",
            "auth/logout",
            200
        )

    def test_course_endpoints(self):
        """Test course-related endpoints"""
        print("\n" + "="*50)
        print("TESTING COURSE ENDPOINTS")
        print("="*50)
        
        # Test get all courses
        success, courses = self.run_test(
            "Get All Courses",
            "GET",
            "courses",
            200
        )
        
        course_id = None
        if success and courses and len(courses) > 0:
            course_id = courses[0].get('course_id')
            print(f"   Found {len(courses)} courses. First course ID: {course_id}")
            
            # Test get specific course
            if course_id:
                self.run_test(
                    "Get Specific Course",
                    "GET",
                    f"courses/{course_id}",
                    200
                )
                
                # Test course enrollment
                self.run_test(
                    "Enroll in Course",
                    "POST",
                    f"courses/{course_id}/enroll",
                    200
                )
                
                # Test get course modules
                self.run_test(
                    "Get Course Modules",
                    "GET",
                    f"courses/{course_id}/modules",
                    200
                )
        else:
            print("   No courses found for further testing")

    def test_student_dashboard(self):
        """Test student dashboard endpoint"""
        print("\n" + "="*50)
        print("TESTING STUDENT DASHBOARD")
        print("="*50)
        
        success, dashboard = self.run_test(
            "Get Student Dashboard",
            "GET",
            "student/dashboard",
            200
        )
        
        if success and dashboard:
            print(f"   Credits: {dashboard.get('credits', 'N/A')}")
            print(f"   Enrolled Courses: {len(dashboard.get('enrolled_courses', []))}")
            print(f"   Total Enrollments: {dashboard.get('enrollments_count', 'N/A')}")

    def test_instructor_dashboard(self):
        """Test instructor dashboard endpoint"""
        print("\n" + "="*50)
        print("TESTING INSTRUCTOR DASHBOARD")
        print("="*50)
        
        # This might fail if the user is not an instructor, but we should test it
        success, dashboard = self.run_test(
            "Get Instructor Dashboard",
            "GET",
            "instructor/dashboard",
            403  # Expecting 403 since test user is a student
        )

    def test_ai_endpoints(self):
        """Test AI assistant endpoints"""
        print("\n" + "="*50)
        print("TESTING AI ENDPOINTS")
        print("="*50)
        
        # First, we need a video ID to test AI assistant
        # Let's get courses and find a video
        success, courses = self.run_test(
            "Get Courses for AI Test",
            "GET",
            "courses",
            200
        )
        
        video_id = None
        if success and courses and len(courses) > 0:
            course_id = courses[0].get('course_id')
            if course_id:
                # Get modules
                success, modules = self.run_test(
                    "Get Modules for AI Test",
                    "GET",
                    f"courses/{course_id}/modules",
                    200
                )
                
                if success and modules and len(modules) > 0:
                    module_id = modules[0].get('module_id')
                    if module_id:
                        # Get videos
                        success, videos = self.run_test(
                            "Get Videos for AI Test",
                            "GET",
                            f"modules/{module_id}/videos",
                            200
                        )
                        
                        if success and videos and len(videos) > 0:
                            video_id = videos[0].get('video_id')
                            print(f"   Found video for AI test: {video_id}")
        
        # Test AI assistant
        if video_id:
            self.run_test(
                "Ask AI Assistant",
                "POST",
                "ai/ask",
                200,
                data={
                    "video_id": video_id,
                    "question": "What is this video about?"
                }
            )
        else:
            print("   No video found for AI testing")

    def test_payment_endpoints(self):
        """Test payment endpoints"""
        print("\n" + "="*50)
        print("TESTING PAYMENT ENDPOINTS")
        print("="*50)
        
        # Test payment history
        self.run_test(
            "Get Payment History",
            "GET",
            "payments/history",
            200
        )
        
        # Test checkout (free package)
        self.run_test(
            "Checkout Free Package",
            "POST",
            "payments/checkout",
            200,
            data={"package_type": "free"}
        )

    def test_admin_endpoints(self):
        """Test admin endpoints (should fail for non-admin users)"""
        print("\n" + "="*50)
        print("TESTING ADMIN ENDPOINTS")
        print("="*50)
        
        # These should return 403 for non-admin users
        self.run_test(
            "Get All Users (Admin)",
            "GET",
            "admin/users",
            403
        )
        
        self.run_test(
            "Get Admin Analytics",
            "GET",
            "admin/analytics",
            403
        )

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting KnowFlow API Testing...")
        print(f"Base URL: {self.base_url}")
        print(f"Session Token: {self.session_token[:20]}...")
        print(f"User ID: {self.user_id}")
        
        # Run all test suites
        self.test_auth_endpoints()
        self.test_course_endpoints()
        self.test_student_dashboard()
        self.test_instructor_dashboard()
        self.test_ai_endpoints()
        self.test_payment_endpoints()
        self.test_admin_endpoints()
        
        # Print final results
        print("\n" + "="*60)
        print("FINAL RESULTS")
        print("="*60)
        print(f"📊 Tests passed: {self.tests_passed}/{self.tests_run}")
        
        success_rate = (self.tests_passed / self.tests_run) * 100 if self.tests_run > 0 else 0
        print(f"📈 Success rate: {success_rate:.1f}%")
        
        # Show failed tests
        failed_tests = [t for t in self.test_results if not t["success"]]
        if failed_tests:
            print(f"\n❌ Failed Tests ({len(failed_tests)}):")
            for test in failed_tests:
                print(f"   - {test['name']}: Expected {test['expected_status']}, got {test['actual_status']}")
                if test['error']:
                    error_preview = str(test['error'])[:100] + "..." if len(str(test['error'])) > 100 else str(test['error'])
                    print(f"     Error: {error_preview}")
        
        return 0 if self.tests_passed == self.tests_run else 1

def main():
    tester = KnowFlowAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())