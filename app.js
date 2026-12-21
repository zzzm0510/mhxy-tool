(function bootstrapGhostFinder() {
  'use strict';

  const { createApp } = window.Vue;
  const geometry = window.GhostGeometry;

  createApp({
    data() {
      return {
        maps: window.GHOST_MAPS || [],
        selectedMapId: 'jianye',
        coordInput: '',
        activePoint: null,
        hoverPoint: null,
        hoverPosition: { left: 0, top: 0 },
        imageStatus: 'loading',
        errorMessage: '',
        inputError: '',
        fitWidth: 640,
        resizeFrame: null,
      };
    },

    computed: {
      currentMap() {
        return this.maps.find((map) => map.id === this.selectedMapId) || null;
      },

      activeRange() {
        if (!this.activePoint || !this.currentMap) {
          return null;
        }
        return geometry.buildRange(this.activePoint.x, this.activePoint.y, this.currentMap);
      },

      hasResult() {
        return Boolean(this.activePoint && this.activeRange && this.imageStatus === 'loaded');
      },

      markerStyle() {
        return geometry.pointStyle(this.activePoint, this.currentMap);
      },

      searchRangeStyle() {
        return geometry.rangeStyle(this.activeRange, this.currentMap);
      },

      hoverTooltipStyle() {
        return {
          left: `${this.hoverPosition.left}px`,
          top: `${this.hoverPosition.top}px`,
        };
      },

      markerClasses() {
        if (!this.activePoint || !this.currentMap) {
          return {};
        }

        const ratioX = this.activePoint.x / this.currentMap.maxX;
        const ratioY = this.activePoint.y / this.currentMap.maxY;
        return {
          'label-below': ratioY > 0.88,
          'label-align-left': ratioX < 0.08,
          'label-align-right': ratioX > 0.92,
        };
      },

      mapStageStyle() {
        return {
          width: `${Math.round(this.fitWidth)}px`,
        };
      },

      resultAnnouncement() {
        if (!this.hasResult) {
          return '';
        }
        const range = this.activeRange;
        return `${this.currentMap.name}，任务坐标 ${this.activePoint.x}，${this.activePoint.y}。搜索范围 X ${range.minX} 至 ${range.maxX}，Y ${range.minY} 至 ${range.maxY}。`;
      },
    },

    methods: {
      clearResult() {
        this.coordInput = '';
        this.activePoint = null;
        this.hoverPoint = null;
        this.errorMessage = '';
        this.inputError = '';
      },

      selectMap(mapId) {
        if (mapId === this.selectedMapId) {
          return;
        }
        this.selectedMapId = mapId;
        this.handleMapChange();
      },

      handleCoordinateInput() {
        this.inputError = '';
        this.activePoint = null;
      },

      handleMapChange() {
        this.clearResult();
        this.imageStatus = 'loading';
        this.fitWidth = 640;
        this.$nextTick(this.updateFitWidth);
      },

      handleImageLoad() {
        this.imageStatus = 'loaded';
        this.errorMessage = '';
        this.$nextTick(this.updateFitWidth);
      },

      handleImageError() {
        this.imageStatus = 'error';
        this.activePoint = null;
        this.hoverPoint = null;
        this.errorMessage = `地图底图加载失败：${this.currentMap?.image || '未知文件'}`;
      },

      locate(x, y, options = {}) {
        const range = geometry.buildRange(x, y, this.currentMap);
        if (!range) {
          this.activePoint = null;
          this.errorMessage = '当前地图或坐标配置无效，请检查后重试。';
          return false;
        }

        this.activePoint = { x: Number(x), y: Number(y) };
        this.coordInput = `${x}.${y}`;
        this.errorMessage = '';
        this.inputError = '';

        if (options.reveal) {
          this.$nextTick(this.revealActivePoint);
        }
        return true;
      },

      submitCoordinates() {
        this.inputError = '';
        this.errorMessage = '';

        if (!this.currentMap) {
          this.activePoint = null;
          this.errorMessage = '请先选择有效地图。';
          return;
        }

        if (this.imageStatus !== 'loaded') {
          this.errorMessage = '请等待地图加载完成后再生成范围。';
          return;
        }

        const point = geometry.parseCoordinatePair(this.coordInput, this.currentMap);
        if (!point) {
          this.activePoint = null;
          this.inputError = `请输入 X.Y，例如 127.121；当前地图 X 0–${this.currentMap.maxX}，Y 0–${this.currentMap.maxY}`;
          return;
        }

        this.locate(point.x, point.y, { reveal: true });
      },

      handleMapClick(event) {
        if (this.imageStatus !== 'loaded' || !this.currentMap) {
          return;
        }

        const rect = event.currentTarget.getBoundingClientRect();
        const point = geometry.pointFromClick(
          event.clientX,
          event.clientY,
          rect,
          this.currentMap,
        );

        if (point) {
          this.locate(point.x, point.y);
        }
      },

      handleMapMove(event) {
        if (this.imageStatus !== 'loaded' || !this.currentMap) {
          return;
        }

        const rect = event.currentTarget.getBoundingClientRect();
        const point = geometry.pointFromClick(
          event.clientX,
          event.clientY,
          rect,
          this.currentMap,
        );
        if (!point) {
          return;
        }

        const localX = event.clientX - rect.left;
        const localY = event.clientY - rect.top;
        const tooltipWidth = 112;
        const tooltipHeight = 32;
        const preferredLeft = localX + 16;
        const preferredTop = localY + 18;

        this.hoverPoint = point;
        this.hoverPosition = {
          left: geometry.clamp(
            preferredLeft + tooltipWidth > rect.width
              ? localX - tooltipWidth - 12
              : preferredLeft,
            4,
            Math.max(4, rect.width - tooltipWidth - 4),
          ),
          top: geometry.clamp(
            preferredTop + tooltipHeight > rect.height
              ? localY - tooltipHeight - 12
              : preferredTop,
            4,
            Math.max(4, rect.height - tooltipHeight - 4),
          ),
        };
      },

      handleMapLeave() {
        this.hoverPoint = null;
      },

      updateFitWidth() {
        const viewport = this.$refs.mapViewport;
        const image = this.$refs.mapImage;
        if (!viewport || !image?.naturalWidth || !image?.naturalHeight) {
          return;
        }

        const style = window.getComputedStyle(viewport);
        const horizontalPadding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
        const verticalPadding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
        const availableWidth = Math.max(220, viewport.clientWidth - horizontalPadding);
        const availableHeight = Math.max(220, viewport.clientHeight - verticalPadding);
        const imageRatio = image.naturalWidth / image.naturalHeight;

        this.fitWidth = Math.max(
          220,
          Math.floor(Math.min(availableWidth, availableHeight * imageRatio)),
        );
      },

      revealActivePoint() {
        if (!this.activePoint || !this.currentMap) {
          return;
        }

        const viewport = this.$refs.mapViewport;
        const stage = this.$refs.mapStage;
        if (!viewport || !stage) {
          return;
        }

        const pointX = (this.activePoint.x / this.currentMap.maxX) * stage.clientWidth;
        const pointY = (1 - this.activePoint.y / this.currentMap.maxY) * stage.clientHeight;
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        viewport.scrollTo({
          left: stage.offsetLeft + pointX - viewport.clientWidth / 2,
          top: stage.offsetTop + pointY - viewport.clientHeight / 2,
          behavior: reducedMotion ? 'auto' : 'smooth',
        });
      },

      handleWindowResize() {
        if (this.resizeFrame) {
          window.cancelAnimationFrame(this.resizeFrame);
        }
        this.resizeFrame = window.requestAnimationFrame(() => {
          this.updateFitWidth();
          this.resizeFrame = null;
        });
      },
    },

    mounted() {
      if (!geometry.isValidMap(this.currentMap)) {
        this.imageStatus = 'error';
        this.errorMessage = '默认地图配置无效，请检查 maps.js。';
      }
      window.addEventListener('resize', this.handleWindowResize);
      this.$nextTick(this.updateFitWidth);
    },

    beforeUnmount() {
      window.removeEventListener('resize', this.handleWindowResize);
      if (this.resizeFrame) {
        window.cancelAnimationFrame(this.resizeFrame);
      }
    },
  }).mount('#app');
})();
