import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { StepCard } from './StepCard';
import { Step } from '../types';

const mockStep: Step = {
  id: 'test-step',
  title: 'Test Step',
  description: 'This is a test step',
  dependsOn: [],
  skillLevel: 'basic',
  mode: 'DIY',
  materials: [
    { name: 'Test Material', qty: 5, unit: 'kg' }
  ],
  tools: [
    { name: 'Test Tool' }
  ],
  estimates: {
    durationH: 2.5,
    cost: 100
  },
  checks: ['Check item 1', 'Check item 2']
};

const mockDependencies: Step[] = [
  { id: 'dep1', title: 'Dependency 1', dependsOn: [] },
  { id: 'dep2', title: 'Dependency 2', dependsOn: [] }
];

describe('StepCard', () => {
  it('should render step information correctly', () => {
    render(<StepCard step={mockStep} stepNumber={1} dependencies={[]} />);
    
    expect(screen.getByText('Step 1')).toBeInTheDocument();
    expect(screen.getByText('Test Step')).toBeInTheDocument();
    expect(screen.getByText('This is a test step')).toBeInTheDocument();
    expect(screen.getByText('basic')).toBeInTheDocument();
    expect(screen.getByText('DIY')).toBeInTheDocument();
  });

  it('should render materials and tools', () => {
    render(<StepCard step={mockStep} stepNumber={1} dependencies={[]} />);
    
    expect(screen.getByText('Test Material (5 kg)')).toBeInTheDocument();
    expect(screen.getByText('Test Tool')).toBeInTheDocument();
  });

  it('should render estimates', () => {
    render(<StepCard step={mockStep} stepNumber={1} dependencies={[]} />);
    
    expect(screen.getByText('2.5h')).toBeInTheDocument();
    expect(screen.getByText('$100.00')).toBeInTheDocument();
  });

  it('should render dependencies', () => {
    render(<StepCard step={mockStep} stepNumber={1} dependencies={mockDependencies} />);
    
    expect(screen.getByText('Dependency 1')).toBeInTheDocument();
    expect(screen.getByText('Dependency 2')).toBeInTheDocument();
  });

  it('should render checklist items', () => {
    render(<StepCard step={mockStep} stepNumber={1} dependencies={[]} />);
    
    expect(screen.getByText('☐ Check item 1')).toBeInTheDocument();
    expect(screen.getByText('☐ Check item 2')).toBeInTheDocument();
  });

  it('should toggle completion status', () => {
    render(<StepCard step={mockStep} stepNumber={1} dependencies={[]} />);
    
    const toggleButton = screen.getByText('Mark Done');
    expect(toggleButton).toBeInTheDocument();
    
    fireEvent.click(toggleButton);
    expect(screen.getByText('✓ Completed')).toBeInTheDocument();
  });
});
