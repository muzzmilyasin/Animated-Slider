# Animated Slider

A fullscreen animated slider website with canvas mask reveal effects, built with vanilla HTML, CSS, and JavaScript.

## Features

- **Auto-sliding presentation** - Slides change automatically every 3 seconds
- **Canvas mask animations** - Images reveal through animated circular masks with subtle motion
- **Interactive navigation** - Click numbered buttons (01, 02, 03) or use arrow keys
- **Parallax effects** - Elements move subtly on mouse movement
- **Responsive design** - Adapts to mobile and desktop screens
- **Performance optimized** - Detects low-power devices and adjusts accordingly
- **Accessibility compliant** - Screen reader support and keyboard navigation

## File Structure

```
Animated Slider/
├── index.html          # Main HTML structure
├── style.css           # All styling and animations
├── script.js           # JavaScript functionality
└── README.md           # This documentation
```

## Usage

1. Open `index.html` in a web browser
2. The slider will automatically start cycling through slides
3. Use numbered buttons (01, 02, 03) to navigate manually
4. Use arrow keys (←/→) for keyboard navigation
5. Click "Hire" button to visit GitHub profile

## Customization

### Adding New Slides

1. Add a new `<article>` element in the `#slides` container:
```html
<article class="slide" data-order="3" data-color="#your-color" data-img="your-image-url">
  <div class="fake-bg" style="background:linear-gradient(180deg,#your-color 0%, #dark-color 60%);"></div>
  <div class="slide-inner">
    <div class="title-block">
      <div class="mask-wrap">
        <h1 class="title">YOUR TITLE</h1>
      </div>
      <p class="subtitle">Your description text here.</p>
      <a href="#" class="view-gallery">View Gallery →</a>
    </div>
    <div class="canvas-wrap">
      <canvas class="canvas" width="840" height="840"></canvas>
    </div>
  </div>
</article>
```

### Changing Autoplay Speed

Edit `script.js` line 20:
```javascript
const autoplayInterval = 3000; // Change to desired milliseconds
```

### Updating Colors

The website uses CSS custom properties in `style.css`:
```css
:root {
  --bg: #0f1113;        /* Background color */
  --muted: #bfc7d1;     /* Text color */
  --accent: #ff6b6b;    /* Accent color */
}
```

### Modifying Canvas Animation

Canvas reveal animation can be adjusted in `script.js`:
- `duration: 700` - Animation duration in milliseconds
- Mask radius and position in `drawMasked()` function

## Browser Support

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## Performance Notes

- Canvas animations are disabled on low-power devices (< 4 CPU cores or < 4GB RAM)
- Images are preloaded for smooth transitions
- Responsive design reduces complexity on mobile devices

## Credits

Created by [muzzmilyasin](https://github.com/muzzmilyasin)

## License

MIT License - Feel free to use and modify for your projects.