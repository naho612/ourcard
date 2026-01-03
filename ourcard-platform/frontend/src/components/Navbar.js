import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Container, Navbar, Nav, Button, Dropdown, Badge } from 'react-bootstrap';
import { 
  CreditCardFill, 
  WalletFill, 
  HouseFill, 
  BoxArrowInRight,
  PersonPlusFill,
  PersonCircle,
  BoxArrowRight,
  ShieldFill,
  BellFill,
  GearFill
} from 'react-bootstrap-icons';
import { useAuth } from '../context/AuthContext';

const CustomNavbar = () => {
  const { auth, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <Navbar bg="dark" variant="dark" expand="lg" className="py-3 shadow">
      <Container>
        <Navbar.Brand as={Link} to="/" className="d-flex align-items-center">
          <CreditCardFill size={28} className="me-2 text-primary" />
          <span className="fw-bold fs-4">OurCard</span>
        </Navbar.Brand>
        
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="ms-auto align-items-center">
            {auth.isAuthenticated ? (
              <>
                {/* Dashboard Link */}
                <Nav.Link as={Link} to="/dashboard" className="mx-2">
                  <HouseFill size={18} className="me-1" />
                  Dashboard
                </Nav.Link>
                
                {/* Add Money Link */}
                <Nav.Link as={Link} to="/add-money" className="mx-2">
                  <WalletFill size={18} className="me-1" />
                  Add Money
                </Nav.Link>
                
                {/* Cards Link */}
                <Nav.Link as={Link} to="/cards" className="mx-2">
                  <CreditCardFill size={18} className="me-1" />
                  Cards
                </Nav.Link>
                
                {/* Admin Link (only for admins) */}
                {auth.isAdmin && (
                  <Dropdown className="mx-2">
                    <Dropdown.Toggle variant="outline-warning" id="dropdown-admin">
                      <ShieldFill size={18} className="me-1" />
                      Admin
                    </Dropdown.Toggle>
                    <Dropdown.Menu>
                      <Dropdown.Item as={Link} to="/admin">
                        <GearFill className="me-2" /> Dashboard
                      </Dropdown.Item>
                      <Dropdown.Item as={Link} to="/admin/users">
                        <PersonCircle className="me-2" /> Users
                      </Dropdown.Item>
                      <Dropdown.Item as={Link} to="/admin/deposits">
                        <WalletFill className="me-2" /> Deposits
                      </Dropdown.Item>
                      <Dropdown.Item as={Link} to="/admin/payment-methods">
                        <CreditCardFill className="me-2" /> Payment Methods
                      </Dropdown.Item>
                    </Dropdown.Menu>
                  </Dropdown>
                )}
                
                {/* User Dropdown */}
                <Dropdown align="end" className="mx-2">
                  <Dropdown.Toggle variant="outline-light" id="dropdown-user">
                    <div className="d-flex align-items-center">
                      <PersonCircle size={20} className="me-2" />
                      <div className="text-start">
                        <div className="small">{auth.user?.name}</div>
                        <Badge bg={auth.user?.kycStatus === 'verified' ? 'success' : 'warning'} className="small">
                          {auth.user?.kycStatus || 'KYC Pending'}
                        </Badge>
                      </div>
                    </div>
                  </Dropdown.Toggle>
                  
                  <Dropdown.Menu>
                    <Dropdown.Header>
                      <div className="small text-muted">Wallet Balance</div>
                      <div className="fw-bold">${auth.user?.walletBalance?.toFixed(2) || '0.00'}</div>
                    </Dropdown.Header>
                    <Dropdown.Divider />
                    <Dropdown.Item as={Link} to="/profile">
                      <PersonCircle className="me-2" /> Profile
                    </Dropdown.Item>
                    <Dropdown.Item as={Link} to="/transactions">
                      <CreditCardFill className="me-2" /> Transactions
                    </Dropdown.Item>
                    <Dropdown.Divider />
                    <Dropdown.Item onClick={handleLogout} className="text-danger">
                      <BoxArrowRight className="me-2" /> Logout
                    </Dropdown.Item>
                  </Dropdown.Menu>
                </Dropdown>
              </>
            ) : (
              <>
                {/* Login/Register for non-authenticated users */}
                <Nav.Link as={Link} to="/login" className="mx-2">
                  <BoxArrowInRight size={18} className="me-1" />
                  Login
                </Nav.Link>
                <Button as={Link} to="/register" variant="primary" className="mx-2">
                  <PersonPlusFill size={18} className="me-1" />
                  Sign Up
                </Button>
              </>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default CustomNavbar;