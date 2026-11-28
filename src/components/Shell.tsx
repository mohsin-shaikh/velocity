import * as stylex from '@stylexjs/stylex';
import { Link, Outlet } from '@tanstack/react-router';
import { Icon } from './Icon';
import { s } from './styles';

export function Shell() {
  return (
    <div {...stylex.props(s.shell)}>
      <aside {...stylex.props(s.sidebar)}>
        <Link to="/" {...stylex.props(s.brand)}>
          <span {...stylex.props(s.logo)}>v</span> velocity<span {...stylex.props(s.green)}>.</span>
        </Link>
        <div {...stylex.props(s.workspace)}>
          <span {...stylex.props(s.workspaceIcon)}>S</span>
          <span>
            Studio workspace
            <br />
            <span {...stylex.props(s.small)}>Your team's space</span>
          </span>
        </div>
        <nav aria-label="Main navigation" {...stylex.props(s.nav)}>
          <div {...stylex.props(s.navLabel)}>WORKSPACE</div>
          <Link
            to="/"
            activeOptions={{ exact: true }}
            {...stylex.props(s.navLink)}
            activeProps={stylex.props(s.navLink, s.navActive)}
          >
            <Icon name="grid" size={17} /> Projects <span {...stylex.props(s.navCount)}>10k</span>
          </Link>
          <Link
            to="/activity"
            {...stylex.props(s.navLink)}
            activeProps={stylex.props(s.navLink, s.navActive)}
          >
            <Icon name="pulse" size={17} /> Activity
          </Link>
          <Link
            to="/about"
            preload={false}
            {...stylex.props(s.navLink)}
            activeProps={stylex.props(s.navLink, s.navActive)}
          >
            <Icon name="info" size={17} /> About this demo
          </Link>
        </nav>
        <div {...stylex.props(s.sideBottom)}>
          <span {...stylex.props(s.liveDot)} /> A little less friction.
          <br />A lot more momentum.
          <br />
          <span {...stylex.props(s.small)}>Built to keep you moving.</span>
        </div>
      </aside>
      <div {...stylex.props(s.main)}>
        <header {...stylex.props(s.header)}>
          <div {...stylex.props(s.desktopCrumb)}>
            Workspace <Icon name="chevron" size={12} />
            <span>Studio</span>
          </div>
          <Link to="/" {...stylex.props(s.mobileBrand)}>
            velocity.
          </Link>
          <div {...stylex.props(s.topRight)}>
            <Link to="/activity">Team activity</Link>
            <span {...stylex.props(s.avatar)} title="Alex Morgan">
              AM
            </span>
          </div>
        </header>
        <main id="main" {...stylex.props(s.content)}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
