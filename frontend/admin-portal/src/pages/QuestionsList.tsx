import { useMemo, useState, Fragment } from 'react'
import { Link } from 'react-router-dom'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  createColumnHelper,
  SortingState,
  ColumnFiltersState,
} from '@tanstack/react-table'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Dialog, Transition, Menu, Combobox } from '@headlessui/react'
import {
  MagnifyingGlassIcon,
  PlusIcon,
  EllipsisVerticalIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  PencilIcon,
  TrashIcon,
  CheckIcon,
  ChevronUpDownIcon,
} from '@heroicons/react/24/outline'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'

type Question = {
  id: string
  category: string
  question: string
  updatedAt: string
}

// Generate mock data
const generateMockQuestions = (count: number): Question[] => {
  const categories = ['Infrastructure', 'Security', 'Observability', 'Automation', 'Reliability']
  const questions: Question[] = []
  
  for (let i = 1; i <= count; i++) {
    questions.push({
      id: `Q${i.toString().padStart(3, '0')}`,
      category: categories[Math.floor(Math.random() * categories.length)],
      question: `How does your organization handle ${['deployment', 'monitoring', 'security', 'automation', 'scaling'][Math.floor(Math.random() * 5)]} for Kubernetes workloads?`,
      updatedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
    })
  }
  
  return questions
}

const categories = ['All', 'Infrastructure', 'Security', 'Observability', 'Automation', 'Reliability']

export function QuestionsList() {
  const [data] = useState(() => generateMockQuestions(250))
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const [selectedCategory, setSelectedCategory] = useState(categories[0])
  const [query, setQuery] = useState('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

  const columnHelper = createColumnHelper<Question>()

  const columns = useMemo(
    () => [
      columnHelper.accessor('id', {
        header: 'ID',
        cell: (info) => (
          <span className="font-mono text-xs text-[rgb(var(--text-muted))]">{info.getValue()}</span>
        ),
        size: 80,
      }),
      columnHelper.accessor('category', {
        header: 'Category',
        cell: (info) => (
          <span className="inline-block rounded-full bg-[rgb(var(--brand))]/10 px-2 py-1 text-xs font-medium text-[rgb(var(--brand-light))]">
            {info.getValue()}
          </span>
        ),
        size: 140,
      }),
      columnHelper.accessor('question', {
        header: 'Question',
        cell: (info) => (
          <span className="line-clamp-2 text-sm text-[rgb(var(--text))]">{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor('updatedAt', {
        header: 'Updated',
        cell: (info) => (
          <span className="text-xs text-[rgb(var(--text-muted))]">
            {new Date(info.getValue()).toLocaleDateString()}
          </span>
        ),
        size: 120,
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <QuestionActions questionId={row.original.id} />
        ),
        size: 80,
      }),
    ],
    [columnHelper]
  )

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      columnFilters,
      globalFilter,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    globalFilterFn: 'includesString',
  })

  // Apply category filter
  const rows = useMemo(() => {
    const tableRows = table.getRowModel().rows
    if (selectedCategory === 'All') {
      return tableRows
    }
    return tableRows.filter((row) => row.original.category === selectedCategory)
  }, [table, selectedCategory])

  // Virtualization
  const parentRef = useMemo(() => ({ current: null as HTMLDivElement | null }), [])
  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 60,
    overscan: 10,
  })

  const filteredCategories = 
    query === ''
      ? categories
      : categories.filter((cat) =>
          cat.toLowerCase().includes(query.toLowerCase())
        )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[rgb(var(--text))]">Questions</h1>
          <p className="mt-2 text-sm text-[rgb(var(--text-muted))]">
            Manage assessment questions and categories
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/admin/questions/new">
            <Button>
              <PlusIcon className="mr-2 h-5 w-5" />
              New Question
            </Button>
          </Link>
          <Button variant="secondary" onClick={() => setIsCreateModalOpen(true)}>
            Quick Create
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          {/* Search */}
          <div className="relative flex-1">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[rgb(var(--text-muted))]" />
            <input
              type="text"
              placeholder="Search questions..."
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              className="w-full rounded-lg border border-[rgb(var(--border-subtle))] bg-[rgb(var(--surface-secondary))] pl-10 pr-4 py-2.5 text-sm text-[rgb(var(--text))] placeholder-[rgb(var(--text-muted))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand))] focus:ring-offset-2"
            />
          </div>

          {/* Category Filter */}
          <Combobox value={selectedCategory} onChange={setSelectedCategory}>
            <div className="relative w-full md:w-64">
              <Combobox.Input
                className="w-full rounded-lg border border-[rgb(var(--border-subtle))] bg-[rgb(var(--surface-secondary))] px-4 py-2.5 pr-10 text-sm text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand))] focus:ring-offset-2"
                displayValue={(category: string) => category}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter by category"
              />
              <Combobox.Button className="absolute inset-y-0 right-0 flex items-center pr-3">
                <ChevronUpDownIcon className="h-5 w-5 text-[rgb(var(--text-muted))]" aria-hidden="true" />
              </Combobox.Button>
              <Transition
                as={Fragment}
                leave="transition ease-in duration-100"
                leaveFrom="opacity-100"
                leaveTo="opacity-0"
                afterLeave={() => setQuery('')}
              >
                <Combobox.Options className="absolute z-10 mt-2 max-h-60 w-full overflow-auto rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--surface))] py-1 shadow-lg focus:outline-none">
                  {filteredCategories.length === 0 && query !== '' ? (
                    <div className="relative cursor-default select-none px-4 py-2 text-sm text-[rgb(var(--text-muted))]">
                      Nothing found.
                    </div>
                  ) : (
                    filteredCategories.map((category) => (
                      <Combobox.Option
                        key={category}
                        value={category}
                        className={({ active }) =>
                          `relative cursor-pointer select-none px-4 py-2 text-sm ${
                            active
                              ? 'bg-[rgb(var(--brand))]/10 text-[rgb(var(--brand-light))]'
                              : 'text-[rgb(var(--text))]'
                          }`
                        }
                      >
                        {({ selected }) => (
                          <>
                            <span className={`block truncate ${selected ? 'font-semibold' : 'font-normal'}`}>
                              {category}
                            </span>
                            {selected && (
                              <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-[rgb(var(--brand-light))]">
                                <CheckIcon className="h-5 w-5" aria-hidden="true" />
                              </span>
                            )}
                          </>
                        )}
                      </Combobox.Option>
                    ))
                  )}
                </Combobox.Options>
              </Transition>
            </div>
          </Combobox>
        </div>

        <div className="mt-4 text-sm text-[rgb(var(--text-muted))]">
          Showing {rows.length} of {data.length} questions
        </div>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        <div
          ref={parentRef as any}
          className="relative h-[600px] overflow-auto"
          style={{ contain: 'strict' }}
        >
          <table className="w-full">
            <thead className="sticky top-0 z-10 bg-[rgb(var(--surface-secondary))]">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className="border-b border-[rgb(var(--border))] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[rgb(var(--text-muted))]"
                      style={{ width: header.getSize() }}
                    >
                      {header.isPlaceholder ? null : (
                        <div
                          className={`flex items-center gap-2 ${
                            header.column.getCanSort() ? 'cursor-pointer select-none' : ''
                          }`}
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {header.column.getCanSort() && (
                            <span>
                              {header.column.getIsSorted() === 'asc' ? (
                                <ChevronUpIcon className="h-4 w-4" />
                              ) : header.column.getIsSorted() === 'desc' ? (
                                <ChevronDownIcon className="h-4 w-4" />
                              ) : (
                                <ChevronUpDownIcon className="h-4 w-4 opacity-50" />
                              )}
                            </span>
                          )}
                        </div>
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody
              style={{
                height: `${rowVirtualizer.getTotalSize()}px`,
                position: 'relative',
              }}
            >
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const row = rows[virtualRow.index]
                return (
                  <tr
                    key={row.id}
                    className="border-b border-[rgb(var(--border))] hover:bg-[rgb(var(--surface-secondary))] transition"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: `${virtualRow.size}px`,
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3" style={{ width: cell.column.getSize() }}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Quick Create Modal */}
      <QuickCreateModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} />
    </div>
  )
}

function QuestionActions({ questionId }: { questionId: string }) {
  return (
    <Menu as="div" className="relative inline-block text-left">
      <Menu.Button className="inline-flex items-center justify-center h-8 w-8 rounded-lg text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--surface-secondary))] transition focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand))] focus:ring-offset-2">
        <EllipsisVerticalIcon className="h-5 w-5" />
      </Menu.Button>
      <Transition
        as={Fragment}
        enter="transition ease-out duration-100"
        enterFrom="transform opacity-0 scale-95"
        enterTo="transform opacity-100 scale-100"
        leave="transition ease-in duration-75"
        leaveFrom="transform opacity-100 scale-100"
        leaveTo="transform opacity-0 scale-95"
      >
        <Menu.Items className="absolute right-0 z-10 mt-2 w-48 origin-top-right rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--surface))] shadow-lg focus:outline-none">
          <div className="py-1">
            <Menu.Item>
              {({ active }) => (
                <Link
                  to={`/admin/questions/${questionId}/edit`}
                  className={`flex items-center gap-3 px-4 py-2 text-sm ${
                    active
                      ? 'bg-[rgb(var(--surface-secondary))] text-[rgb(var(--text))]'
                      : 'text-[rgb(var(--text-secondary))]'
                  }`}
                >
                  <PencilIcon className="h-4 w-4" />
                  Edit
                </Link>
              )}
            </Menu.Item>
            <Menu.Item>
              {({ active }) => (
                <button
                  className={`flex w-full items-center gap-3 px-4 py-2 text-sm ${
                    active
                      ? 'bg-[rgb(var(--error))]/10 text-[rgb(var(--error))]'
                      : 'text-[rgb(var(--text-secondary))]'
                  }`}
                  onClick={() => console.log('Delete', questionId)}
                >
                  <TrashIcon className="h-4 w-4" />
                  Delete
                </button>
              )}
            </Menu.Item>
          </div>
        </Menu.Items>
      </Transition>
    </Menu>
  )
}

function QuickCreateModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [question, setQuestion] = useState('')
  const [category, setCategory] = useState('Infrastructure')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    console.log('Create question:', { question, category })
    setQuestion('')
    setCategory('Infrastructure')
    onClose()
  }

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/50" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--surface))] p-6 shadow-xl transition-all">
                <Dialog.Title as="h3" className="text-lg font-semibold text-[rgb(var(--text))]">
                  Quick Create Question
                </Dialog.Title>
                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="category" className="block text-sm font-medium text-[rgb(var(--text-secondary))] mb-2">
                      Category
                    </label>
                    <select
                      id="category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-lg border border-[rgb(var(--border-subtle))] bg-[rgb(var(--surface-secondary))] px-4 py-2.5 text-sm text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand))] focus:ring-offset-2"
                    >
                      {categories.slice(1).map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="question" className="block text-sm font-medium text-[rgb(var(--text-secondary))] mb-2">
                      Question
                    </label>
                    <textarea
                      id="question"
                      rows={4}
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      className="w-full rounded-lg border border-[rgb(var(--border-subtle))] bg-[rgb(var(--surface-secondary))] px-4 py-2.5 text-sm text-[rgb(var(--text))] placeholder-[rgb(var(--text-muted))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand))] focus:ring-offset-2"
                      placeholder="Enter question text..."
                      required
                    />
                  </div>
                  <div className="flex gap-3">
                    <Button type="submit" className="flex-1">
                      Create
                    </Button>
                    <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>
                      Cancel
                    </Button>
                  </div>
                </form>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  )
}
