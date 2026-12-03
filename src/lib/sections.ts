/** The article's section index, shared by the table of contents and presentation mode. */

export interface ArticleSection {
  id: string
  number: string
  title: string
}

export const SECTIONS: ArticleSection[] = [
  { id: 'hero', number: '00', title: 'The Art of Being Thin' },
  { id: 'project', number: '01', title: 'Why a tree, of all things?' },
  { id: 'the-problem', number: '02', title: 'Every road has a direction' },
  { id: 'complexity', number: '03', title: 'The factorial wall' },
  { id: 'relaxation', number: '04', title: 'If you can\'t be exact, relax' },
  { id: 'trees', number: '05', title: 'The tree beneath the tour' },
  { id: 'thinness', number: '06', title: 'The art of being thin' },
  { id: 'circulation', number: '07', title: 'Making ends meet' },
  { id: 'resistance', number: '08', title: 'What electricity knows' },
  { id: 'max-entropy', number: '09', title: 'Leaving it to chance' },
  { id: 'concentration', number: '10', title: 'A little luck, everywhere' },
  { id: 'spectral', number: '11', title: 'Where electricity falls short' },
  { id: 'conclusion', number: '12', title: 'Beyond the trees' },
]
