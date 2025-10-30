import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Wizard } from './pages/Wizard';
import { Plan } from './pages/Plan';
import './App.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/" element={<Wizard />} />
            <Route path="/plan" element={<Plan />} />
          </Routes>
        </div>
      </Router>
    </QueryClientProvider>
  );
}

export default App;
