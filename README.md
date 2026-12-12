# Rock 'Em

Two AI boxers fight it out in the browser, each driven by a **behavior tree**.
This is a web version of a project from DigiPen's *AI in Games* course, first built in C++ on a custom DirectX engine.
A side panel shows each boxer's tree live: which node is running, which ones succeeded, and which failed.

The trees are the original `.bht` files from the C++ project, loaded unchanged.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/
```

### URL options

| Option       | What it does                                                 |
| ------------ | ------------------------------------------------------------ |
| `?autoplay`  | Skip the title screen. Sound stays off until clicked.        |
| `?ai=0` / `1` | Hide / show the behavior tree panels.                       |
| `?speed=4`   | Run the simulation faster (testing).                         |
| `?hp=2`      | Start both boxers at 2 HP to get to the KO fast (testing).   |

## How it works

```
src/
  bt/            behavior tree core: Node, Leaf, Decorator, BehaviorTree, .bht parser
  nodes/         ports of the C++ nodes (ControlFlow, Decorators, Leaves, Helper)
  trees/         the original .bht files
  world/         Agent, Blackboard, World, setup.js (port of Setup.cpp)
  view/          Three.js: arena, BoxerView, FanView, BallView
  ui/            live tree panel
  main.js        game loop, HUD, controls
```

AI logic and rendering are kept apart. Nodes change agent fields (`position`, `yaw`, `pitch`, `pose`, `color`), and the view classes draw whatever those fields say.
The C++ version swapped between `.sdkmesh` models for each pose. Here a node sets `agent.pose = 'punchLeft'` and the view smoothly moves the arms.

### C++ to JS cheat sheet

| C++ (Rabin Engine)                           | JS                                  |
| -------------------------------------------- | ----------------------------------- |
| `on_enter()` / `on_update(dt)`               | `onEnter()` / `onUpdate(dt)`        |
| `on_success()` / `on_failure()`              | `this.succeed()` / `this.fail()`    |
| `BehaviorNode::on_leaf_enter()`              | nothing (`Leaf` does it)            |
| `child->tick(dt); set_status(...)` in a decorator | `this.passThrough(dt)`         |
| `agent->get_blackboard().get_value<T>("X")`  | `this.bb.get('X')`                  |
| `agents->get_all_agents_by_type("Boxer")`    | `this.world.byType('Boxer')`        |
| `agent->setAgentModel(RedFanCheer)`          | `this.agent.pose = 'cheer'`         |
| `agent->move_toward_point(p, dt)`            | `this.agent.moveToward(p, dt)`      |
| `agent->set_color(c)`                        | `this.agent.color.setRGB(r, g, b)`  |
| `audioManager->PlaySoundEffect(L"...")`      | `this.world.audio.play('punch')`    |
| `RNG::range(a, b)`                           | `range(a, b)` from `bt/rng.js`      |

## The trees

All five trees from the C++ project run, with all 24 of their nodes ported:

| Tree | Agents | What it does |
| ---- | ------ | ------------ |
| **RedBoxer / BlueBoxer** | 2 boxers | Random punch/block/footwork combos. On a KO, the loser falls and the winner backs off and dances. |
| **BoxingCrowd** | 96 fans | A stadium wave during the fight. After the KO the winner's fans cheer and the loser's fans sit down. |
| **Lights** | 115 lights | A formation chasing around the ring with random flashes, then the winner's color after the KO. |
| **KOBirds** | 5 birds | A V formation circling the knocked-out boxer's head. |

A tree only runs when every node it uses is registered in `src/nodes/index.js`. If one is missing, the browser console lists which, and those agents stand still.

Tip: `?hp=2&speed=3` gets you to the KO quickly.

### Differences from the C++ version

- Boxer poses blend smoothly instead of swapping models instantly.
- The KO birds are small birds instead of balls, and circle a bit lower to fit the web boxer's head.
- The ring lights sit 1 unit off the floor, and their colors are read as sRGB, as the engine did.

## Deploy

`.github/workflows/deploy.yml` builds the site and publishes it to GitHub Pages on every push to `main`.
To turn it on once: on GitHub, open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.

To embed it in a portfolio page:

```html
<iframe src="https://<user>.github.io/rockem-web/?autoplay"
        width="800" height="450" style="border:0" allow="autoplay" loading="lazy"></iframe>
```

## Credits

- Original C++ project built on the Rabin Engine framework from DigiPen's CS380/580 course. The engine's code is not included here; the behavior tree core in `src/bt/` was written from scratch.
- Sound effects from the original project (punch, block, woosh, KO, KO birds, crowd), compressed to MP3. Add the source and license for each sound here before publishing.
- Rendering by [three.js](https://threejs.org/).
