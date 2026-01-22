import requests
import sys
import json
from datetime import datetime

class RTLSAPITester:
    def __init__(self, base_url="https://position-tracker-21.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.admin_token = None
        self.manager_token = None
        self.viewer_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_personnel_ids = []
        self.created_zone_ids = []

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json() if response.text else {}
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text}")

            return success, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_auth_endpoints(self):
        """Test authentication endpoints"""
        print("\n" + "="*50)
        print("TESTING AUTHENTICATION ENDPOINTS")
        print("="*50)
        
        # Test registration with different roles
        admin_data = {
            "email": f"test_admin_{datetime.now().strftime('%H%M%S')}@rtls.com",
            "password": "TestPass123!",
            "full_name": "Test Admin",
            "role": "admin"
        }
        
        success, response = self.run_test(
            "Register Admin User",
            "POST",
            "auth/register",
            200,
            data=admin_data
        )
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            print(f"   Admin token obtained: {self.admin_token[:20]}...")

        # Test manager registration
        manager_data = {
            "email": f"test_manager_{datetime.now().strftime('%H%M%S')}@rtls.com",
            "password": "TestPass123!",
            "full_name": "Test Manager",
            "role": "manager"
        }
        
        success, response = self.run_test(
            "Register Manager User",
            "POST",
            "auth/register",
            200,
            data=manager_data
        )
        if success and 'access_token' in response:
            self.manager_token = response['access_token']

        # Test viewer registration
        viewer_data = {
            "email": f"test_viewer_{datetime.now().strftime('%H%M%S')}@rtls.com",
            "password": "TestPass123!",
            "full_name": "Test Viewer",
            "role": "viewer"
        }
        
        success, response = self.run_test(
            "Register Viewer User",
            "POST",
            "auth/register",
            200,
            data=viewer_data
        )
        if success and 'access_token' in response:
            self.viewer_token = response['access_token']

        # Test login with demo credentials
        demo_login = {
            "email": "admin@rtls.com",
            "password": "admin123"
        }
        
        success, response = self.run_test(
            "Login with Demo Credentials",
            "POST",
            "auth/login",
            200,
            data=demo_login
        )

        # Test /auth/me endpoint
        if self.admin_token:
            self.run_test(
                "Get Current User Info",
                "GET",
                "auth/me",
                200,
                token=self.admin_token
            )

        # Test invalid login
        invalid_login = {
            "email": "invalid@rtls.com",
            "password": "wrongpass"
        }
        
        self.run_test(
            "Invalid Login Attempt",
            "POST",
            "auth/login",
            401,
            data=invalid_login
        )

    def test_personnel_endpoints(self):
        """Test personnel management endpoints"""
        print("\n" + "="*50)
        print("TESTING PERSONNEL ENDPOINTS")
        print("="*50)

        if not self.admin_token:
            print("❌ No admin token available, skipping personnel tests")
            return

        # Test create personnel (admin)
        personnel_data = {
            "name": "John Doe",
            "employee_id": f"EMP{datetime.now().strftime('%H%M%S')}",
            "department": "Security",
            "role": "Guard",
            "latitude": 40.7128,
            "longitude": -74.0060,
            "floor": 1
        }

        success, response = self.run_test(
            "Create Personnel (Admin)",
            "POST",
            "personnel",
            200,
            data=personnel_data,
            token=self.admin_token
        )
        if success and 'id' in response:
            self.created_personnel_ids.append(response['id'])

        # Test create personnel with manager token
        if self.manager_token:
            manager_personnel_data = {
                "name": "Jane Smith",
                "employee_id": f"EMP{datetime.now().strftime('%H%M%S')}M",
                "department": "Operations",
                "role": "Supervisor",
                "latitude": 40.7130,
                "longitude": -74.0062,
                "floor": 2
            }

            success, response = self.run_test(
                "Create Personnel (Manager)",
                "POST",
                "personnel",
                200,
                data=manager_personnel_data,
                token=self.manager_token
            )
            if success and 'id' in response:
                self.created_personnel_ids.append(response['id'])

        # Test create personnel with viewer token (should fail)
        if self.viewer_token:
            self.run_test(
                "Create Personnel (Viewer - Should Fail)",
                "POST",
                "personnel",
                403,
                data=personnel_data,
                token=self.viewer_token
            )

        # Test get all personnel
        self.run_test(
            "Get All Personnel",
            "GET",
            "personnel",
            200,
            token=self.admin_token
        )

        # Test get specific personnel
        if self.created_personnel_ids:
            self.run_test(
                "Get Personnel by ID",
                "GET",
                f"personnel/{self.created_personnel_ids[0]}",
                200,
                token=self.admin_token
            )

        # Test update personnel
        if self.created_personnel_ids:
            update_data = {
                "name": "John Doe Updated",
                "employee_id": personnel_data["employee_id"],
                "department": "Security Updated",
                "role": "Senior Guard",
                "latitude": 40.7129,
                "longitude": -74.0061,
                "floor": 1
            }

            self.run_test(
                "Update Personnel",
                "PUT",
                f"personnel/{self.created_personnel_ids[0]}",
                200,
                data=update_data,
                token=self.admin_token
            )

        # Test delete personnel with viewer (should fail)
        if self.viewer_token and self.created_personnel_ids:
            self.run_test(
                "Delete Personnel (Viewer - Should Fail)",
                "DELETE",
                f"personnel/{self.created_personnel_ids[0]}",
                403,
                token=self.viewer_token
            )

    def test_zone_endpoints(self):
        """Test zone management endpoints"""
        print("\n" + "="*50)
        print("TESTING ZONE ENDPOINTS")
        print("="*50)

        if not self.admin_token:
            print("❌ No admin token available, skipping zone tests")
            return

        # Test create zone
        zone_data = {
            "name": "Test Safe Zone",
            "zone_type": "safe",
            "coordinates": [
                [40.7128, -74.0060],
                [40.7138, -74.0060],
                [40.7138, -74.0050],
                [40.7128, -74.0050]
            ],
            "floor": 1
        }

        success, response = self.run_test(
            "Create Zone (Admin)",
            "POST",
            "zones",
            200,
            data=zone_data,
            token=self.admin_token
        )
        if success and 'id' in response:
            self.created_zone_ids.append(response['id'])

        # Test create zone with manager
        if self.manager_token:
            manager_zone_data = {
                "name": "Manager Restricted Zone",
                "zone_type": "restricted",
                "coordinates": [
                    [40.7140, -74.0070],
                    [40.7150, -74.0070],
                    [40.7150, -74.0060],
                    [40.7140, -74.0060]
                ],
                "floor": 2
            }

            success, response = self.run_test(
                "Create Zone (Manager)",
                "POST",
                "zones",
                200,
                data=manager_zone_data,
                token=self.manager_token
            )
            if success and 'id' in response:
                self.created_zone_ids.append(response['id'])

        # Test create zone with viewer (should fail)
        if self.viewer_token:
            self.run_test(
                "Create Zone (Viewer - Should Fail)",
                "POST",
                "zones",
                403,
                data=zone_data,
                token=self.viewer_token
            )

        # Test get all zones
        self.run_test(
            "Get All Zones",
            "GET",
            "zones",
            200,
            token=self.admin_token
        )

    def cleanup_test_data(self):
        """Clean up created test data"""
        print("\n" + "="*50)
        print("CLEANING UP TEST DATA")
        print("="*50)

        # Delete created personnel (admin only)
        for personnel_id in self.created_personnel_ids:
            self.run_test(
                f"Delete Personnel {personnel_id}",
                "DELETE",
                f"personnel/{personnel_id}",
                200,
                token=self.admin_token
            )

        # Delete created zones (admin only)
        for zone_id in self.created_zone_ids:
            self.run_test(
                f"Delete Zone {zone_id}",
                "DELETE",
                f"zones/{zone_id}",
                200,
                token=self.admin_token
            )

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting RTLS API Testing...")
        print(f"Base URL: {self.base_url}")
        
        try:
            self.test_auth_endpoints()
            self.test_personnel_endpoints()
            self.test_zone_endpoints()
            self.cleanup_test_data()
            
            print("\n" + "="*50)
            print("TEST SUMMARY")
            print("="*50)
            print(f"📊 Tests passed: {self.tests_passed}/{self.tests_run}")
            success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
            print(f"📈 Success rate: {success_rate:.1f}%")
            
            if success_rate >= 80:
                print("🎉 Backend API tests mostly successful!")
                return 0
            else:
                print("⚠️  Backend API tests have significant failures")
                return 1
                
        except Exception as e:
            print(f"💥 Critical error during testing: {str(e)}")
            return 1

def main():
    tester = RTLSAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())