import { Feature, TimelineEvent, CodeSnippet, SocialLink } from './types';
import { 
  Brain, 
  Cpu, 
  Globe, 
  Layers, 
  MessageSquare, 
  Share2, 
  Code,
  Facebook,
  Instagram,
  Linkedin,
  Globe2,
  Github,
  Twitter
} from 'lucide-react';

export const FEATURES: Feature[] = [
  {
    title: "Multilingual Tokenizer",
    description: "Specialized segmentation rules adapted for Shina's unique morphology and phonetics.",
    icon: "Cpu"
  },
  {
    title: "POS Tagging",
    description: "High-accuracy Part-of-Speech tagging trained on native Shina corpus data.",
    icon: "Layers"
  },
  {
    title: "Semantic Embeddings",
    description: "Dense vector representations capturing the semantic nuances of Shina dialects.",
    icon: "Brain"
  },
  {
    title: "Dialect Detection",
    description: "Identify Gilgiti, Kohistani, and other regional variations instantly.",
    icon: "Globe"
  }
];

export const TIMELINE: TimelineEvent[] = [
  {
    year: "2022",
    title: "Inception",
    description: "Project conceptualized to bridge the digital gap for Shina language speakers."
  },
  {
    year: "2023",
    title: "Corpus Collection",
    description: "Gathered over 500k words of written and transcribed Shina text."
  },
  {
    year: "2024",
    title: "Alpha Release",
    description: "First public release of shinaNLP python package with basic tokenization."
  },
  {
    year: "2025",
    title: "AI Integration",
    description: "Integration of transformer-based models for translation and sentiment analysis."
  }
];

export const CODE_SNIPPETS: CodeSnippet[] = [
  {
    language: "bash",
    label: "Installation",
    code: `pip install shinaNLP

# Requires Python 3.8+`
  },
  {
    language: "python",
    label: "Quick Start",
    code: `import shinaNLP as sn

# Initialize the pipeline
processor = sn.Pipeline(dialect='gilgiti')

text = "Tu jack baje aale?" 
# Translation: "When will you come?"

# Analyze text
doc = processor.process(text)

print(f"Tokens: {doc.tokens}")
print(f"POS: {doc.pos_tags}")
print(f"Sentiment: {doc.sentiment}")`
  },
  {
    language: "python",
    label: "Advanced",
    code: `from shinaNLP.models import ShinaBert
from shinaNLP.utils import visualize_attention

# Load pre-trained ShinaBERT
model = ShinaBert.load('shina-bert-base-v1')

# Generate Embeddings
embeddings = model.encode("Mosh eik khubsurat zaban han.")

# Visualize logic
visualize_attention(model, embeddings)`
  }
];

export const FAQS = [
  {
    question: "Is shinaNLP open source?",
    answer: "Yes, the core library is available under the MIT license. We encourage community contributions."
  },
  {
    question: "Which dialects are supported?",
    answer: "Currently, Gilgiti and Kohistani dialects have full support. Dras and Gurez dialects are in beta."
  },
  {
    question: "Can I use this for commercial projects?",
    answer: "Absolutely. The MIT license allows for commercial usage without restriction."
  }
];

export const SOCIAL_LINKS: SocialLink[] = [
  { platform: 'Facebook', url: '#', iconName: 'Facebook' },
  { platform: 'Instagram', url: '#', iconName: 'Instagram' },
  { platform: 'LinkedIn', url: '#', iconName: 'Linkedin' },
  { platform: 'Website', url: '#', iconName: 'Globe2' },
  { platform: 'GitHub', url: '#', iconName: 'Github' },
  { platform: 'Twitter', url: '#', iconName: 'Twitter' },
];
