import React from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/common/Header';
import Footer from '../components/common/Footer';
import { 
  FiScissors, FiUsers, FiTrendingUp, FiShield, 
  FiCheck, FiStar, FiClock, FiDollarSign, 
  FiMapPin, FiHeart, FiMessageCircle, FiAward,
  FiArrowRight, FiChevronRight
} from 'react-icons/fi';

const Home = () => {
  const features = [
    {
      icon: FiScissors,
      title: 'Expert Tailors',
      description: 'Verified professionals with years of experience in tailoring and fashion design.'
    },
    {
      icon: FiUsers,
      title: 'Easy Booking',
      description: 'Simple and intuitive process to find and book your preferred tailor in minutes.'
    },
    {
      icon: FiTrendingUp,
      title: 'Real-time Tracking',
      description: 'Track your order from placement to delivery with live status updates.'
    },
    {
      icon: FiShield,
      title: 'Secure Payments',
      description: 'Safe and secure payment processing with multiple payment gateway options.'
    },
    {
      icon: FiClock,
      title: 'Fast Delivery',
      description: 'Get your custom clothing delivered on time with reliable scheduling.'
    },
    {
      icon: FiMessageCircle,
      title: 'Direct Communication',
      description: 'Chat directly with tailors to discuss your requirements and preferences.'
    }
  ];

  const steps = [
    {
      number: '01',
      title: 'Browse Tailors',
      description: 'Search and explore verified tailors based on location, specialty, and ratings.'
    },
    {
      number: '02',
      title: 'Choose Services',
      description: 'Select from a wide range of services including custom suits, alterations, and more.'
    },
    {
      number: '03',
      title: 'Place Order',
      description: 'Provide measurements and special requirements, then place your order.'
    },
    {
      number: '04',
      title: 'Track & Receive',
      description: 'Track your order progress in real-time and receive your finished garment.'
    }
  ];

  const testimonials = [
    {
      name: 'Sarah Johnson',
      role: 'Customer',
      rating: 5,
      comment: 'Taio App made finding the perfect tailor so easy! The quality of work exceeded my expectations.',
      avatar: 'SJ'
    },
    {
      name: 'Michael Chen',
      role: 'Customer',
      rating: 5,
      comment: 'I\'ve ordered multiple custom suits through Taio App. Professional tailors and excellent service!',
      avatar: 'MC'
    },
    {
      name: 'David Rodriguez',
      role: 'Tailor',
      rating: 5,
      comment: 'This platform has helped me grow my business significantly. Great tools and customer support.',
      avatar: 'DR'
    }
  ];

  const stats = [
    { number: '500+', label: 'Active Tailors', icon: FiScissors },
    { number: '10K+', label: 'Happy Customers', icon: FiUsers },
    { number: '25K+', label: 'Orders Completed', icon: FiCheck },
    { number: '4.8', label: 'Average Rating', icon: FiStar }
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow">
        {/* Hero Section */}
        <section className="relative bg-black text-white py-24 overflow-hidden border-b-2 border-black">
          <div className="container mx-auto px-4 relative z-10">
            <div className="max-w-4xl mx-auto text-center">
              <div className="inline-block mb-4 px-4 py-2 bg-white text-black rounded-full border-2 border-white">
                <span className="text-sm font-medium">Trusted by thousands of customers</span>
              </div>
              <h1 className="text-6xl md:text-7xl font-bold mb-6 leading-tight">
                Professional Tailoring
                <br />
                <span className="text-white">Made Simple</span>
              </h1>
              <p className="text-xl md:text-2xl mb-10 text-gray-200 max-w-2xl mx-auto leading-relaxed">
                Connect with expert tailors in your area. From custom suits to alterations, 
                get professional tailoring services delivered right to your door.
              </p>
              <div className="flex flex-col sm:flex-row justify-center items-center gap-4 mb-12">
                <Link 
                  to="/register?role=customer" 
                  className="group bg-white text-black hover:bg-gray-100 font-semibold py-4 px-8 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl flex items-center space-x-2 border-2 border-black"
                >
                  <span>Find a Tailor</span>
                  <FiArrowRight className="group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link 
                  to="/register?role=tailor" 
                  className="group bg-transparent border-2 border-white text-white hover:bg-white hover:text-black font-semibold py-4 px-8 rounded-lg transition-all duration-300 transform hover:scale-105 flex items-center space-x-2"
                >
                  <span>Join as Tailor</span>
                  <FiChevronRight className="group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
              
              {/* Stats Bar */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-16 pt-8 border-t border-white">
                {stats.map((stat, index) => {
                  const Icon = stat.icon;
                  return (
                    <div key={index} className="text-center">
                      <div className="flex items-center justify-center mb-2">
                        <Icon className="text-white mr-2" size={20} />
                        <p className="text-3xl md:text-4xl font-bold">{stat.number}</p>
                      </div>
                      <p className="text-sm text-gray-200">{stat.label}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-24 bg-white">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-bold text-black mb-4">
                Why Choose <span className="text-black underline">Taio App?</span>
              </h2>
              <p className="text-xl text-gray-700 max-w-2xl mx-auto">
                Everything you need for professional tailoring services in one platform
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {features.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div 
                    key={index}
                    className="group p-8 rounded-xl border-2 border-black hover:shadow-lg transition-all duration-300 bg-white"
                  >
                    <div className="bg-black w-16 h-16 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 border-2 border-black">
                      <Icon className="text-white text-2xl" />
                    </div>
                    <h3 className="text-2xl font-bold text-black mb-3">{feature.title}</h3>
                    <p className="text-gray-700 leading-relaxed">{feature.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="py-24 bg-white">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-bold text-black mb-4">
                How It <span className="text-black underline">Works</span>
              </h2>
              <p className="text-xl text-gray-700 max-w-2xl mx-auto">
                Get your custom clothing in four simple steps
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {steps.map((step, index) => (
                <div key={index} className="relative">
                  <div className="bg-white p-8 rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-300 border-t-4 border-black border-2">
                    <div className="text-6xl font-bold text-gray-300 mb-4">{step.number}</div>
                    <h3 className="text-xl font-bold text-black mb-3">{step.title}</h3>
                    <p className="text-gray-700 leading-relaxed">{step.description}</p>
                  </div>
                  {index < steps.length - 1 && (
                    <div className="hidden lg:block absolute top-1/2 -right-4 transform -translate-y-1/2 z-10">
                      <FiChevronRight className="text-black text-3xl" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials Section */}
        <section className="py-24 bg-white">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-bold text-black mb-4">
                What Our <span className="text-black underline">Users Say</span>
              </h2>
              <p className="text-xl text-gray-700 max-w-2xl mx-auto">
                Real reviews from satisfied customers and tailors
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {testimonials.map((testimonial, index) => (
                <div 
                  key={index}
                  className="bg-white p-8 rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-300 border-2 border-black"
                >
                  <div className="flex items-center mb-4">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <FiStar key={i} className="text-black fill-black" />
                    ))}
                  </div>
                  <p className="text-gray-700 mb-6 leading-relaxed italic">
                    "{testimonial.comment}"
                  </p>
                  <div className="flex items-center">
                    <div className="w-12 h-12 rounded-full bg-black flex items-center justify-center text-white font-bold mr-4 border-2 border-black">
                      {testimonial.avatar}
                    </div>
                    <div>
                      <p className="font-semibold text-black">{testimonial.name}</p>
                      <p className="text-sm text-gray-600">{testimonial.role}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Services Highlight */}
        <section className="py-24 bg-black text-white border-b-2 border-black">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto text-center">
              <FiAward className="text-5xl mb-6 mx-auto" />
              <h2 className="text-4xl md:text-5xl font-bold mb-6">
                Wide Range of Tailoring Services
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-12">
                {['Custom Suits', 'Alterations', 'Dressmaking', 'Wedding Attire', 
                  'Formal Wear', 'Casual Wear', 'Traditional', 'Accessories'].map((service, index) => (
                  <div key={index} className="bg-white text-black rounded-lg p-4 hover:bg-gray-100 transition-all duration-300 border-2 border-black">
                    <FiCheck className="inline mr-2" />
                    <span className="font-medium">{service}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="py-24 bg-black text-white">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="text-4xl md:text-5xl font-bold mb-6">
                Ready to Transform Your Wardrobe?
              </h2>
              <p className="text-xl text-gray-200 mb-10 max-w-2xl mx-auto">
                Join thousands of customers and tailors using Taio App to create and manage professional tailoring services.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-4">
                <Link 
                  to="/register?role=customer" 
                  className="group bg-white text-black hover:bg-gray-100 font-semibold py-4 px-8 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl flex items-center justify-center space-x-2 border-2 border-white"
                >
                  <span>Start as Customer</span>
                  <FiArrowRight className="group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link 
                  to="/register?role=tailor" 
                  className="group bg-transparent border-2 border-white text-white hover:bg-white hover:text-black font-semibold py-4 px-8 rounded-lg transition-all duration-300 transform hover:scale-105 flex items-center justify-center space-x-2"
                >
                  <span>Join as Tailor</span>
                  <FiChevronRight className="group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
              <p className="text-gray-300 mt-8 text-sm">
                Already have an account?{' '}
                <Link to="/login" className="text-white hover:underline underline">
                  Sign in here
                </Link>
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Home;

