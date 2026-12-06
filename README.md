# Aura Shop

E-Commerce Website Development Prompt

Create a modern, full-stack e-commerce website with a light, attractive, clean, and premium UI. The website should be fully responsive and optimized for desktop, tablet, and mobile devices.

1. Authentication & User Management

Implement a complete authentication system with:

User registration/signup

User login

Logout

Forgot password

Reset password

Secure password hashing

Email verification using Gmail/SMTP

Send a verification email immediately after registration

Users should not be able to access certain features until their email is verified

Resend verification email option

Session/token-based authentication

Protected user and admin routes

User profile page

Update name, email, phone number, and profile information

Change password

Show clear success/error messages for all authentication actions.

2. Admin Panel

Create a separate, secure Admin Dashboard.

Admin should be able to:

Dashboard

View total users

View total products

View total categories

View total orders

View total revenue

View recent orders

View recent users

Display sales/revenue charts

Product Management

Add products

Edit products

Delete products

View all products

Upload multiple product images

Product name

Description

Price

Discount price

Stock quantity

SKU

Brand

Category

Subcategory

Product status

Featured product option

Category Management

Support multiple categories and subcategories.

For example:

Electronics

Mobiles

Laptops

Accessories

Fashion

Men

Women

Shoes

Home & Kitchen

Furniture

Appliances

Kitchen Accessories

Beauty

Skincare

Makeup

Hair Care

Admin should be able to create, edit, and delete categories and subcategories.

Order Management

Admin can:

View all orders

View order details

Update order status

Cancel orders

Manage refunds

View customer information

View payment information

Filter orders by status/date

Order statuses:

Pending → Confirmed → Processing → Shipped → Delivered → Cancelled

User Management

Admin can:

View all users

Search users

View user details

Activate/deactivate users

Delete users

View user's order history

Manage user roles

Roles should include:

User

Admin

3. E-Commerce Features

Implement:

Homepage

Product listing page

Product details page

Category pages

Search functionality

Product filtering

Sorting

Pagination

Shopping cart

Add to cart

Remove from cart

Update quantity

Wishlist

Product reviews and ratings

Related products

Featured products

New arrivals

Best sellers

Discount/sale products

Display product stock status clearly.

4. Shopping Cart & Checkout

Create a smooth checkout experience.

Checkout should include:

Customer information

Shipping address

Billing address

Order summary

Product quantities

Discounts

Shipping charges

Tax

Final total

Payment method

Place order button

After placing an order:

Generate a unique order ID

Show order confirmation

Send order confirmation email

Save the order in the database

Allow users to view their order history

Allow users to track order status

5. Payment System

Structure the application so that a payment gateway can be integrated easily.

Support a payment flow for:

Online payment

Cash on Delivery

Keep payment processing secure and never store sensitive card information directly in the application database.

6. Email System

Configure Gmail/SMTP email functionality for:

Account verification

Welcome email

Forgot password

Password reset

Order confirmation

Order status updates

Create professional HTML email templates.

7. Website Design

The design should be:

Light theme

Modern

Attractive

Minimal

Premium-looking

User-friendly

Fast

Fully responsive

Use a clean white/light background with tasteful accent colors.

Design inspiration should be similar to a modern professional online shopping platform, but do not copy any existing website's design.

Use:

Rounded cards

Subtle shadows

Clean typography

Beautiful product cards

Smooth hover effects

Modern buttons

Proper spacing

Responsive navigation

Attractive banners

Clean icons

Smooth animations where appropriate

8. Homepage

Create an attractive homepage containing:

Header/Navbar

Logo

Search bar

Categories menu

Login/Register

Wishlist

Cart

Hero banner

Shop Now CTA

Featured Categories

Trending Products

Best Sellers

New Arrivals

Special Offers

Customer reviews

Newsletter subscription

Footer

The homepage should immediately communicate that this is a professional e-commerce store.

9. Header & Navigation

Create a responsive navigation bar containing:

Logo

Home

Shop

Categories

Deals

About

Contact

Search

Wishlist

Cart

User account

On mobile, use a clean hamburger menu.

10. Product Details Page

Display:

Multiple product images

Image zoom

Product name

Brand

Rating

Reviews

Original price

Discounted price

Discount percentage

Stock status

Product description

Specifications

Quantity selector

Add to Cart

Buy Now

Add to Wishlist

Related products

11. User Dashboard

Create a user dashboard with:

Profile

My Orders

Order Details

Wishlist

Addresses

Account Settings

Change Password

Logout

12. Database

Design a proper relational database with appropriate relationships.

Suggested models:

User

Role

Category

Product

ProductImage

Cart

CartItem

Wishlist

Order

OrderItem

Address

Review

Payment

EmailVerificationToken

PasswordResetToken

Use proper foreign keys, indexes, validation, and timestamps.

13. Security

Implement production-quality security:

Password hashing

JWT/session authentication

Role-based authorization

Protected admin routes

Input validation

API validation

Rate limiting where appropriate

Secure cookies/tokens

CSRF protection where applicable

Prevent SQL injection

Prevent XSS

Secure file/image uploads

Environment variables for secrets

Never expose API keys or SMTP credentials on the frontend

14. API Architecture

Create clean and scalable REST APIs (or an equally well-structured API architecture) for:

Authentication

Users

Products

Categories

Cart

Wishlist

Orders

Payments

Reviews

Admin dashboard

Email verification

Use proper HTTP status codes and consistent API response formats.

15. Error Handling

Add proper:

Loading states

Empty states

Error states

Form validation

Toast notifications

API error handling

404 page

Unauthorized page

Admin access protection

Do not allow the UI to break when an API request fails.

16. Performance

Optimize the application for:

Fast page loading

Lazy-loaded images

Optimized product images

Pagination

Efficient database queries

API caching where appropriate

Responsive design

SEO-friendly pages

17. SEO

Implement:

SEO-friendly URLs

Dynamic page titles

Meta descriptions

Product metadata

Open Graph metadata

Sitemap

Robots.txt

Semantic HTML

18. Recommended Tech Stack

Use a modern production-ready stack such as:

Frontend

Next.js / React

TypeScript

Tailwind CSS

Modern component library

React Hook Form

Proper client/server state management

Backend

Node.js

Express.js or Next.js API routes

TypeScript

Database

PostgreSQL

Prisma ORM

Authentication

Secure session/JWT authentication

Gmail/SMTP email verification

Storage

Cloud storage for product images

Structure the project so that individual technologies can be replaced easily if necessary.

19. Code Quality

Follow:

Clean architecture

Reusable components

Modular code

TypeScript types/interfaces

DRY principles

Proper folder structure

Meaningful naming

Environment configuration

Good comments only where necessary

Do not put the entire application into a few huge files.

20. Final Requirement

Build this as a complete, functional full-stack e-commerce application, not just a static UI mockup.

All major buttons, forms, authentication flows, admin functionality, product management, categories, cart, wishlist, checkout, orders, and email verification should actually work.

Before finishing:

Test the authentication flow.

Test Gmail/email verification.

Test admin authorization.

Test CRUD operations.

Test product/category management.

Test cart functionality.

Test checkout/order creation.

Test responsive layouts.

Test validation and error handling.

Fix console errors and broken links.

Provide setup instructions.

Provide required .env variables in a .env.example file.

Provide database migration/seed instructions.

Provide demo admin and user credentials for local development only.

The final result should feel like a real production-ready e-commerce platform, with a polished light theme, excellent UX, secure authentication, Gmail verification, powerful admin panel, multiple categories, and scalable architecture.

This project was built with [ElvoraGo](https://lovable.dev).

## Build with ElvoraGo

Continue developing this project in the [ElvoraGo editor](https://lovable.dev/projects/3999a78d-5d3f-4e09-ac4d-7ad61c9dd467).

- **Ship faster**: describe what you want to build and ElvoraGo handles the code.
- **Stay in sync**: every change made in ElvoraGo is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into ElvoraGo, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
