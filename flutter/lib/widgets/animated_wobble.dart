import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

/// Port of `components/animated-wobble.tsx`: a short tilt on press.
/// It only rebuilds a rotation wrapper, never the parent.
class AnimatedWobble extends StatefulWidget {
  const AnimatedWobble({
    super.key,
    required this.child,
    this.onTap,
    this.wobbleDeg = 20,
    this.haptic = true,
  });

  final Widget child;
  final VoidCallback? onTap;
  final double wobbleDeg;
  final bool haptic;

  @override
  State<AnimatedWobble> createState() => _AnimatedWobbleState();
}

class _AnimatedWobbleState extends State<AnimatedWobble> {
  static const _degToTurns = 1 / 360;
  double _angle = 0;
  Timer? _reset;

  @override
  void dispose() {
    _reset?.cancel();
    super.dispose();
  }

  void _onTap() {
    if (widget.haptic) HapticFeedback.selectionClick();
    setState(() => _angle = -widget.wobbleDeg * _degToTurns);
    _reset?.cancel();
    _reset = Timer(const Duration(milliseconds: 90), () {
      if (mounted) setState(() => _angle = 0);
    });
    widget.onTap?.call();
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: _onTap,
      child: AnimatedRotation(
        turns: _angle,
        duration: const Duration(milliseconds: 120),
        curve: Curves.easeOutBack,
        child: widget.child,
      ),
    );
  }
}
