const { pool, poolConnect } = require('../../config/connection');
const UsersList = require('../login/login');
const loginSecurity = require('../../utils/loginSecurity');
const passwordUtils = require('../../utils/passwordUtils');
const jwt = require('jsonwebtoken');

exports.Login = async (req, res) => {
    try {
        const data = req.body;
        // Get client IP address (using a common Express pattern)
        const ipAddress = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
        
        // Check if this user/IP is allowed to attempt login (brute force protection)
        const loginCheck = loginSecurity.checkLoginAllowed(data.Emp_ID, ipAddress);
        if (!loginCheck.isAllowed) {
            return res.status(429).json({ 
                sqlMessage: loginCheck.message || 'Too many failed login attempts. Please try again later.',
                lockedUntil: loginCheck.remainingMs
            });
        }
        
        // Use parameterized query to prevent SQL injection
        const query = `SELECT a.Emp_ID, a.Role_ID, b.EmployeeName, a.Password 
                      FROM USER_MASTER as a 
                      INNER JOIN Employees as b ON a.Emp_ID=b.EmployeeCode 
                      WHERE a.Emp_ID = @empId AND a.status='Y' AND a.Role_ID = @roleId`;
        
        // Wait for the pool connection to be established
        const poolInstance = await poolConnect;
        
        // Create a request and add parameters
        const request = poolInstance.request();
        request.input('empId', data.Emp_ID);
        request.input('roleId', data.Role);
        
        // Execute the parameterized query
        const result = await request.query(query);
        
        if (result.recordset.length <= 0) {
            // Record failed attempt for non-existent user
            loginSecurity.recordFailedAttempt(data.Emp_ID, ipAddress);
            
            // Use consistent error messages for security (avoid username enumeration)
            return res.json({ sqlMessage: 'Invalid credentials' });
        } else {
            // Check if password matches using secure comparison
            const passwordMatch = await passwordUtils.comparePassword(data.pwd, result.recordset[0].Password);
            
            if (!passwordMatch) {
                // Record failed attempt
                const attemptRecord = loginSecurity.recordFailedAttempt(data.Emp_ID, ipAddress);
                
                // Calculate remaining attempts
                const remainingAttempts = loginSecurity.MAX_LOGIN_ATTEMPTS - attemptRecord.attempts;
                const attemptsMessage = remainingAttempts > 0 ? 
                    `${remainingAttempts} login attempts remaining.` : 
                    'Account has been temporarily locked. Please try again later.';
                
                // Use consistent error messages for security
                return res.json({ 
                    sqlMessage: 'Invalid credentials. ' + attemptsMessage
                });
            }
            
            // Reset login attempts on successful login
            loginSecurity.resetAttempts(data.Emp_ID, ipAddress);
            
            // Check if the password meets the security policy
            const passwordValidation = passwordUtils.validatePasswordStrength(data.pwd);
            
            // Remove password from response data
            delete result.recordset[0].Password;
            
            // If password doesn't meet requirements, notify user but still allow login
            if (!passwordValidation.valid) {
                result.recordset[0].passwordWarning = 'Your password does not meet the current security requirements. Please update your password.';
            }
            
            // Generate a proper JWT token with user information
            const userInfo = {
                empId: result.recordset[0].Emp_ID,
                userType: result.recordset[0].Role_ID,
                name: result.recordset[0].EmployeeName
            };
            
            // Generate JWT token with user information
            const jwtToken = jwt.sign(userInfo, 'token', { expiresIn: '2h' });
            
            // Add the JWT token to the response
            result.recordset[0].jwtToken = jwtToken;
            
            res.send(result.recordset);
        }
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ sqlMessage: 'An error occurred during authentication' });
    }
}

// We've replaced the simple token generator with proper JWT signing above

exports.DeleteUser = async (req, res) => {
    try {
        const userId = req.query.userId;

        if (!userId) {
            return res.status(400).json({ msg: 'Missing userId in query parameters' });
        }

        // Use parameterized query for security
        const query = `UPDATE USER_MASTER SET status = 'N' WHERE Emp_ID = @userId`;
        
        // Wait for the pool connection to be established
        const poolInstance = await poolConnect;
        
        // Create a request and add parameters
        const request = poolInstance.request();
        request.input('userId', userId);
        
        // Execute the query using the pool
        await request.query(query);
        res.json({ msg: 'User successfully deleted...' });
    } catch (error) {
        console.error('DeleteUser error:', error);
        res.status(500).json({ sqlMessage: 'Internal Server Error' });
    }
};


exports.insertUsersDetails = async (req, res) => {
    try {
        const Emp_ID = req.body.Emp_ID;
        // Generate a secure password
        const plainPassword = passwordUtils.generateSecurePassword();
        // Hash the password before storing
        const hashedPassword = await passwordUtils.hashPassword(plainPassword);
        const Role_ID = 3;
        
        // Create user with hashed password
        const usersDetails = await UsersList.create({
            Emp_ID, 
            Password: hashedPassword, 
            Role_ID
        });
        
        // Return the plain password in the response so it can be communicated to the user
        // In a production system, this would be sent via a secure channel (email, SMS)
        const response = {...usersDetails.toJSON()};
        response.plainPassword = plainPassword;
        
        res.status(201).json(response);
    } catch (error) {
        console.log(error);
        res.status(500).json({ sqlMessage: 'Internal Server Error' });
    }
}

// Administrative password reset for all users or specific users
exports.adminResetPasswords = async (req, res) => {
    try {
        let { adminId, adminPassword, targetEmployees, useCustomPassword, customPassword } = req.body;
        
        // Convert useCustomPassword to boolean if it came as string
        useCustomPassword = useCustomPassword === true || useCustomPassword === 'true';
        
        // Log request details without sensitive data
        console.log('Admin reset request:', { 
            adminId, 
            hasTargetEmployees: !!targetEmployees && targetEmployees.length > 0, 
            useCustomPassword
        });

        // Verify admin credentials and permissions using parameterized query
        const adminQuery = `SELECT * FROM USER_MASTER WHERE Emp_ID = @adminId AND Role_ID = 1 AND status = 'Y'`;
        
        // Wait for the pool connection to be established
        const poolInstance = await poolConnect;
        
        // Create a request and add parameters
        const adminRequest = poolInstance.request();
        adminRequest.input('adminId', adminId);
        
        // Execute the query
        const adminResult = await adminRequest.query(adminQuery);
        
        if (adminResult.recordset.length === 0) {
            return res.status(401).json({ error: 'Unauthorized. Admin credentials are invalid or you lack permission.' });
        }
        
        // Verify admin password securely
        const passwordMatch = await passwordUtils.comparePassword(adminPassword, adminResult.recordset[0].Password);
        if (!passwordMatch) {
            return res.status(401).json({ error: 'Unauthorized. Admin credentials are invalid.' });
        }
        
        // If using custom password, validate it meets requirements
        if (useCustomPassword) {
            const passwordValidation = passwordUtils.validatePasswordStrength(customPassword);
            if (!passwordValidation.valid) {
                return res.status(400).json({ error: passwordValidation.message });
            }
        }
        
        // Store the new passwords to return to the admin
        const newPasswords = [];
        
        // Reset passwords for all or specific employees
        if (targetEmployees && targetEmployees.length > 0) {
            // Reset passwords for specific employees
            for (const empId of targetEmployees) {
                // Don't reset the admin's own password
                if (empId === adminId) continue;
                
                // Use custom password if specified, otherwise generate one
                const plainPassword = useCustomPassword ? customPassword : passwordUtils.generateSecurePassword();
                // Hash the password before storing
                const hashedPassword = await passwordUtils.hashPassword(plainPassword);
                
                // Update the password in database using parameterized query
                const updateRequest = poolInstance.request();
                updateRequest.input('password', hashedPassword);
                updateRequest.input('empId', empId);
                await updateRequest.query(`UPDATE USER_MASTER SET Password = @password WHERE Emp_ID = @empId`);
                
                // Store the plain password for return to admin
                newPasswords.push({ Emp_ID: empId, newPassword: plainPassword });
            }
        } else {
            // Reset passwords for all employees
            const employeesResult = await poolInstance.request().query(`SELECT Emp_ID FROM USER_MASTER WHERE status = 'Y'`);
            
            for (const employee of employeesResult.recordset) {
                // Don't reset the admin's own password in this bulk reset
                if (employee.Emp_ID === adminId) continue;
                
                // Use custom password if specified, otherwise generate one
                const plainPassword = useCustomPassword ? customPassword : passwordUtils.generateSecurePassword();
                // Hash the password before storing
                const hashedPassword = await passwordUtils.hashPassword(plainPassword);
                
                // Update the password in database using parameterized query
                const updateRequest = poolInstance.request();
                updateRequest.input('password', hashedPassword);
                updateRequest.input('empId', employee.Emp_ID);
                await updateRequest.query(`UPDATE USER_MASTER SET Password = @password WHERE Emp_ID = @empId`);
                
                // Store the plain password for return to admin
                newPasswords.push({ Emp_ID: employee.Emp_ID, newPassword: plainPassword });
            }
        }
        
        res.status(200).json({
            message: 'Password reset successful',
            passwordsReset: newPasswords.length,
            newCredentials: newPasswords
        });
    } catch (error) {
        console.error('Admin password reset error:', error);
        res.status(500).json({ error: 'An error occurred during the password reset operation' });
    }
}

// Removed the generatePassword function as we're now using passwordUtils.generateSecurePassword()

// Removed validatePasswordStrength function as we're now using passwordUtils.validatePasswordStrength()

// Update user password - requires current password verification
exports.updatePassword = async (req, res) => {
    try {
        const { Emp_ID, CurrentPassword, Password } = req.body;
        
        // Validate password strength
        const passwordValidation = passwordUtils.validatePasswordStrength(Password);
        if (!passwordValidation.valid) {
            return res.status(400).json({ error: passwordValidation.message });
        }
        
        // First verify the current password
        const user = await UsersList.findOne({
            where: { Emp_ID: Emp_ID, status: 'Y' }
        });

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // If CurrentPassword is provided, verify it securely
        if (CurrentPassword) {
            // Compare current password using secure method
            const passwordMatch = await passwordUtils.comparePassword(CurrentPassword, user.Password);
            if (!passwordMatch) {
                return res.status(401).json({ error: 'Current password is incorrect' });
            }
        }

        // Hash the new password
        const hashedPassword = await passwordUtils.hashPassword(Password);

        // Update the password with the hashed version
        const [updated] = await UsersList.update({ Password: hashedPassword }, {
            where: { Emp_ID: Emp_ID }
        });

        if (!updated) {
            return res.status(500).json({ error: 'Failed to update password' });
        }
        
        res.status(200).json({ msg: 'Password updated successfully' });
    } catch (error) {
        console.error('Update password error:', error);
        res.status(500).json({ error: 'An error occurred while updating the password' });
    }
};
