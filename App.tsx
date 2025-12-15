import React from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Playground from './components/Playground';
import Features from './components/Features';
import UsageGuide from './components/UsageGuide';
import Contribution from './components/Contribution';
import DeveloperContact from './components/DeveloperContact';
import Footer from './components/Footer';
import ChatBot from './components/ChatBot';
import { ToastProvider } from './components/ToastProvider';

const App = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 selection:bg-neon-purple selection:text-white overflow-x-hidden font-sans">
      <ToastProvider>
        <Navbar />
        <main>
          <Hero />
          <Playground />
          <Features />
          <UsageGuide />
          <Contribution />
          <DeveloperContact />
        </main>
        <Footer />
        <ChatBot />
      </ToastProvider>
    </div>
  );
};

export default App;