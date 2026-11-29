import { useState } from 'react'
import { sectionPage } from '../../../data/navigation'
import type { ProjectItem, UiText } from '../../../data/translations'
import ReadMoreButton from '../../common/ReadMoreButton'
import PageHead from '../../newspaper/PageHead'
import { usePrintEdition } from '../../../hooks/usePrintEdition'
import ProjectCard from './ProjectCard'

// Two full rows of the two-column catalogue
const INITIAL_VISIBLE_COUNT = 4

interface ProjectsSectionProps {
  isDark: boolean
  ui: UiText
  projects: ProjectItem[]
}

export default function ProjectsSection({ isDark, ui, projects }: ProjectsSectionProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  // The print edition carries every project
  const { isPrinting } = usePrintEdition()
  const hairline = isDark ? 'border-night-border' : 'border-cream-border'
  // Projects are stored oldest first; show the most recent work first
  const newestFirstProjects = [...projects].reverse()
  const visibleProjects =
    isExpanded || isPrinting ? newestFirstProjects : newestFirstProjects.slice(0, INITIAL_VISIBLE_COUNT)

  return (
    <section
      id="projects"
      className={`relative w-full py-20 md:py-28 px-6 border-t transition-colors duration-500 scroll-mt-6 ${
        isDark ? 'border-night-divider' : 'border-cream-divider'
      }`}
    >
      <div className="max-w-6xl mx-auto">
        <PageHead
          isDark={isDark}
          page={sectionPage('projects')}
          section={ui.navProjects}
          kicker={ui.projectsBadge}
          heading={ui.projectsHeading}
          deck={ui.projectsLead}
        />

        {/* Exhibition catalogue: double rules top and bottom, two columns split by a hairline from md up */}
        <ol
          className={`grid grid-cols-1 md:grid-cols-2 border-t-[3px] border-b border-double transition-colors duration-500 ${hairline}`}
        >
          {visibleProjects.map((project, index) => {
            const isRightColumn = index % 2 === 1
            return (
              <li
                key={project.id}
                className={`py-8 md:py-10 transition-colors duration-500 ${hairline} ${index > 0 ? 'border-t' : ''} ${
                  index === 1 ? 'md:border-t-0' : ''
                } ${isRightColumn ? 'md:pl-8 lg:pl-10 md:border-l' : 'md:pr-8 lg:pr-10'}`}
              >
                <ProjectCard project={project} index={index} isDark={isDark} ui={ui} />
              </li>
            )
          })}
        </ol>

        {projects.length > INITIAL_VISIBLE_COUNT && (
          <ReadMoreButton
            isDark={isDark}
            ui={ui}
            isExpanded={isExpanded}
            onToggle={() => setIsExpanded((prev) => !prev)}
          />
        )}
      </div>
    </section>
  )
}
